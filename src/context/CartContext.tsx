import { onValue, ref, set } from 'firebase/database';
import React, { ReactNode, createContext, useContext, useEffect, useState } from 'react';
import { auth, database } from '../services/connectionFirebase';

// Definição do Item do Carrinho
export interface CartItem {
  id: string;
  modelo: string;
  marca: string;
  cor: string;
  tamanho: string;
  preco: number;
  quantidade: number;
  imagem?: string; // Preparado para uso futuro
}

interface CartContextData {
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, 'quantidade'>) => void;
  removeFromCart: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  cartTotal: number;
  cartCount: number;
}

const CartContext = createContext<CartContextData>({} as CartContextData);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const user = auth.currentUser;

  // 1. Carregar e Sincronizar Carrinho do Firebase
  useEffect(() => {
    if (!user) {
      setCart([]); // Limpa se deslogar
      return;
    }

    const cartRef = ref(database, `users/${user.uid}/cart`);
    const unsubscribe = onValue(cartRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        // Firebase pode retornar objeto se os índices não forem sequenciais, garantimos array
        const cartList = Array.isArray(data) ? data : Object.values(data);
        setCart(cartList.filter(Boolean)); // Remove nulos potenciais
      } else {
        setCart([]);
      }
    });

    return () => unsubscribe();
  }, [user]);

  // 2. Função Auxiliar para Salvar no Firebase
  const saveCartToFirebase = async (newCart: CartItem[]) => {
    if (!user) {
      // Se não estiver logado, mantém apenas no estado local (sessão atual)
      setCart(newCart);
      return;
    }
    try {
      await set(ref(database, `users/${user.uid}/cart`), newCart);
    } catch (error) {
      console.error("Erro ao sincronizar carrinho:", error);
    }
  };

  // 3. Actions do Carrinho
  const addToCart = (newItem: Omit<CartItem, 'quantidade'>) => {
    // Trabalha com cópia do estado atual para resposta imediata
    const currentCart = [...cart];
    const existingItemIndex = currentCart.findIndex(item => item.id === newItem.id);

    if (existingItemIndex >= 0) {
      // Item já existe, incrementa
      currentCart[existingItemIndex].quantidade += 1;
    } else {
      // Novo item
      currentCart.push({ ...newItem, quantidade: 1 });
    }
    
    saveCartToFirebase(currentCart);
  };

  const removeFromCart = (itemId: string) => {
    const newCart = cart.filter(item => item.id !== itemId);
    saveCartToFirebase(newCart);
  };

  const updateQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
      return;
    }

    const newCart = cart.map(item => 
      item.id === itemId ? { ...item, quantidade } : item
    );
    saveCartToFirebase(newCart);
  };

  const clearCart = () => {
    saveCartToFirebase([]);
  };

  // 4. Cálculos Derivados (Totais)
  const cartTotal = cart.reduce((total, item) => total + (item.preco * item.quantidade), 0);
  const cartCount = cart.reduce((count, item) => count + item.quantidade, 0);

  return (
    <CartContext.Provider value={{ 
      cart, 
      addToCart, 
      removeFromCart, 
      updateQuantity, 
      clearCart, 
      cartTotal,
      cartCount 
    }}>
      {children}
    </CartContext.Provider>
  );
};

// Hook personalizado
export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart deve ser usado dentro de um CartProvider');
  }
  return context;
};