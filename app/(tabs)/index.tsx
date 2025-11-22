import { createStackNavigator } from "@react-navigation/stack";
import { onAuthStateChanged, User } from 'firebase/auth';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StatusBar, View } from 'react-native';

// Importação do Contexto do Carrinho
import { CartProvider } from "../../src/context/CartContext";

// Importação de todas as telas
import AlimentacaoScreen from "../../src/screens/AlimentacaoScreen";
import LoginScreen from "../../src/screens/Auth/LoginScreen";
import RegisterScreen from "../../src/screens/Auth/RegisterScreen";
import BiometriaScreen from "../../src/screens/BiometriaScreen";
import DashboardScreen from "../../src/screens/DashboardScreen";
import HomeScreen from "../../src/screens/HomeScreen";
import ListaUsuarios from "../../src/screens/ListaUsuarios";
import LotesScreen from "../../src/screens/LotesScreen";
import PedidosScreen from "../../src/screens/PedidosScreen";
import PeixesScreen from "../../src/screens/PeixesScreen";
import PerfilScreen from "../../src/screens/PerfilScreen";
import TanquesScreen from "../../src/screens/TanquesScreen";
import PlaceholderScreen from "../../src/screens/TelaPlaceholder";
import { auth } from "../../src/services/connectionFirebase";

// --- DEFINIÇÕES DE TIPO GLOBAIS (Schema Nine Half) ---

export type Tanque = {
  id: string; 
  name: string; 
  location: string; 
  volume: number; // Capacidade em Pares
  createdAt?: string;
  updatedAt?: string;
  // Campos operacionais
  currentLoad?: number; 
  occupancyRate?: number;
  // Legado (Mantido para compatibilidade segura)
  comprimento?: number;
  largura?: number; 
  profundidade?: number; 
  status?: 'ativo' | 'manutencao' | 'inativo';
  tipo?: 'concreto' | 'fibra' | 'terra' | 'outro';
};

export type Peixe = {
  id: string; 
  // Campos Nine Half (Oficiais)
  marca?: string;
  modelo?: string;
  cor?: string;
  tamanho?: string; // Grade
  preco?: string;   // Preço Base
  // Campos Legados (Mapeados)
  nomePopular: string; 
  nomeCientifico: string; 
  familia: string;
  temperaturaIdeal: string; 
  phIdeal: string; 
  observacoes?: string;
  oxigenioIdeal?: string;
  salinidadeIdeal?: string;
  dietaRecomendada?: string;
  cicloVida?: string;
};

export type Lote = {
  id: string; 
  nomeLote: string; 
  quantidade: number;
  quantidadeInicial: number;
  
  // Dados do Produto (Denormalizados)
  productId?: string;
  marca?: string;
  modelo?: string;
  cor?: string;
  tamanho?: string;
  
  // Financeiro
  custoUnitario?: number;
  precoVenda?: number;
  
  // Logística
  fornecedor: string; 
  tanqueId: string;
  tanqueNome: string; 
  dataInicio: string; // Data Entrada
  dataEstimadaColheita?: string; // Previsão Saída
  
  observacoes?: string;
  status?: 'ativo' | 'colhido' | 'transferido' | 'doente'; // ativo / esgotado / hold
  
  // Legado
  especie: string; 
  pesoInicialMedio: number;
  comprimentoInicialMedio?: number; // Mapeado para Grade no Drop
  faseCultivo?: 'alevinagem' | 'recria' | 'engorda' | 'terminacao';
  createdAt?: string;
  updatedAt?: string;
};

export type AlimentacaoRegistro = {
  id: string; 
  data: string; 
  loteId: string; 
  loteNome: string;
  
  // Care & Maintenance
  servico?: string; // Limpeza, Restauração
  nivelSujeira?: number;
  quantidadeFornecida: number; // Insumo usado (ml)
  custoRacao?: number; // Custo do serviço
  
  // Legado
  sobrasEstimadas: number;
  biomassaCalculada: number; 
  taxaAlimentarAplicada: number;
  tipoRacao?: string;
  frequenciaAlimentacao?: number;
  conversaoAlimentar?: number;
  custoRacao?: number;
  observacoes?: string;
};

export type BiometriaRegistro = {
  id: string; 
  data: string; 
  loteId: string; 
  loteNome: string;
  
  // Legit Check & Quality
  reprovados?: number;
  taxaAprovacao?: number;
  scoreCondicao?: number;
  condicaoCaixa?: string;
  itemsInspecionados?: number;
  
  // Legado
  mortalidadeRegistrada: number; 
  pesoMedioCalculado: number; 
  biomassaTotalEstimada: number;
  observacoes?: string;
  comprimentoMedio?: number;
  taxaCrescimentoDiario?: number;
  conversaoAlimentar?: number;
  uniformidade?: number;
  sobrevivencia?: number;
  quantidadePeixesInicial?: number;
  quantidadePeixesAtual?: number;
  racaoConsumida?: number;
};

export type Pedido = {
  id: string;
  cliente: string;
  produto: string; // Resumo textual
  quantidade: number;
  valor: number;
  status: 'pendente' | 'processando' | 'concluido' | 'cancelado';
  dataEntrega: string;
  timestamp: number;
  createdAt?: string;
  updatedAt?: string;
  
  // Dados Detalhados
  items?: Array<{
    id: string;
    modelo: string;
    marca: string;
    tamanho: string;
    preco: number;
    quantidade: number;
  }>;
  
  // Metadados de Entrega
  telefoneCliente?: string;
  emailCliente?: string;
  enderecoEntrega?: string;
  observacoes?: string;
  
  // Venda Manual
  loteId?: string;
  marca?: string;
  modelo?: string;
  
  prioridade?: 'baixa' | 'media' | 'alta';
  formaPagamento?: 'dinheiro' | 'cartao' | 'transferencia' | 'pix';
  statusPagamento?: 'pendente' | 'pago' | 'parcial';
};

// --- TIPOS DE NAVEGAÇÃO ---
export type RootStackParamList = {
  Home: undefined; 
  Login: undefined; 
  Register: undefined; 
  Dashboard: undefined;
  Perfil: { userId?: string }; 
  Tanques: undefined; 
  Lotes: undefined; 
  Peixes: undefined;
  Alimentacao: undefined; 
  Biometria: undefined; 
  Relatorios: undefined;
  ListaUsuarios: undefined;
  Pedidos: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();

// --- COMPONENTES DE NAVEGAÇÃO ---
function AuthStack() {
  return (
    <Stack.Navigator 
      screenOptions={{ 
        headerShown: false,
        gestureEnabled: true,
        cardStyle: { backgroundColor: '#0A0F1E' } 
      }}
    >
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
    </Stack.Navigator>
  );
}

function AppStack() {
  return (
    <Stack.Navigator 
      screenOptions={{ 
        headerShown: false,
        gestureEnabled: true,
        cardStyle: { backgroundColor: '#0A0F1E' },
        animation: 'slide_from_right'
      }}
    >
      <Stack.Screen name="Dashboard" component={DashboardScreen} />
      <Stack.Screen name="Perfil" component={PerfilScreen} />
      <Stack.Screen name="Tanques" component={TanquesScreen} />
      <Stack.Screen name="Lotes" component={LotesScreen} />
      <Stack.Screen name="Peixes" component={PeixesScreen} />
      <Stack.Screen name="Alimentacao" component={AlimentacaoScreen} />
      <Stack.Screen name="Biometria" component={BiometriaScreen} />
      <Stack.Screen name="Relatorios" component={PlaceholderScreen} />
      <Stack.Screen name="ListaUsuarios" component={ListaUsuarios} />
      <Stack.Screen name="Pedidos" component={PedidosScreen} />
    </Stack.Navigator>
  );
}

export default function RootStack() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (loading) setLoading(false);
    });
    return unsubscribe;
  }, [loading]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0A0F1E' }}>
        <StatusBar barStyle="light-content" backgroundColor="#0A0F1E" />
        <ActivityIndicator size="large" color="#F59E0B" />
      </View>
    );
  }

  return (
    <CartProvider>
      {user ? <AppStack /> : <AuthStack />}
    </CartProvider>
  );
}