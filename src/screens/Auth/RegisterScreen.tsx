import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { ref, set } from "firebase/database";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { RootStackParamList } from "../../../app/(tabs)/index";
import { AuthButton, InputField, SwitchAuthLink } from "../../components/common/AuthUI";
import { auth, database } from "../../services/connectionFirebase";

type NavigationProps = StackNavigationProp<RootStackParamList, "Register">;

export default function RegisterScreen() {
  const navigation = useNavigation<NavigationProps>();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [telefone, setTelefone] = useState("");
  const [cidade, setCidade] = useState("");
  const [estado, setEstado] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({
    nome: false,
    email: false,
    senha: false,
  });

  // Animações
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const validateFields = () => {
    const newErrors = {
      nome: !nome.trim(),
      email: !email.trim(),
      senha: !senha.trim() || senha.length < 6,
    };
    setErrors(newErrors);
    return !newErrors.nome && !newErrors.email && !newErrors.senha;
  };

  const handleRegister = async () => {
    if (!validateFields()) {
      Alert.alert("Atenção", "Por favor, preencha todos os campos obrigatórios (*) corretamente.");
      return;
    }
    
    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, senha);
      const { uid } = userCredential.user;
      // Mantém a estrutura original do banco de dados para não quebrar lógica existente
      await set(ref(database, `users/${uid}/profile`), {
        nome,
        email,
        telefone,
        cidade,
        estado,
        nomePropriedade: '', // Campo mantido para compatibilidade (pode ser usado como 'Endereço Principal' no futuro)
        productionType: 'Cliente Varejo', // Default atualizado para contexto de loja
        createdAt: new Date().toISOString(),
      });
      // O listener de autenticação cuidará da navegação
    } catch (error: any) {
      let msg = "Não foi possível criar a conta.";
      if (error.code === 'auth/email-already-in-use') {
        msg = "Este e-mail já está em uso.";
      } else if (error.code === 'auth/invalid-email') {
        msg = "O formato do e-mail é inválido.";
      }
      Alert.alert("Erro no Cadastro", msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <ImageBackground 
        source={require('../../../assets/images/logo.jpg')}
        style={styles.backgroundImage}
        resizeMode="cover"
        blurRadius={10} // Blur consistente com as outras telas
      >
        <View style={styles.gradientOverlay} />
        
        <KeyboardAvoidingView 
          style={styles.container} 
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <ScrollView 
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <Animated.View 
              style={[
                styles.cardWrapper,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }],
                }
              ]}
            >
              <View style={styles.card}>
                
                {/* Logo / Identidade Visual */}
                <View style={styles.logoContainer}>
                  <View style={styles.logoBg}>
                    <Ionicons name="footsteps" size={28} color="#F59E0B" />
                  </View>
                </View>

                <View style={styles.header}>
                  <Text style={styles.title}>Crie sua conta</Text>
                  <Text style={styles.subtitle}>
                    Entre para o clube <Text style={styles.brandText}>Nine Half</Text>
                  </Text>
                </View>

                <View style={styles.form}>
                  
                  <InputField
                    label="Nome Completo *"
                    icon="person-outline"
                    value={nome}
                    onChangeText={setNome}
                    placeholder="Como quer ser chamado?"
                    error={errors.nome}
                    errorMessage="Nome é obrigatório"
                  />

                  <InputField
                    label="E-mail *"
                    icon="mail-outline"
                    value={email}
                    onChangeText={setEmail}
                    placeholder="seu@email.com"
                    keyboardType="email-address"
                    error={errors.email}
                    errorMessage="E-mail é obrigatório"
                  />

                  <InputField
                    label="Senha *"
                    icon="lock-closed-outline"
                    value={senha}
                    onChangeText={setSenha}
                    placeholder="Mínimo 6 caracteres"
                    secureTextEntry={!showPassword}
                    error={errors.senha}
                    errorMessage="Senha deve ter no mínimo 6 caracteres"
                  >
                    <Pressable onPress={() => setShowPassword(!showPassword)} style={styles.eyeButton}>
                        <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={22} color="#94A3B8" />
                    </Pressable>
                  </InputField>

                  <View style={styles.optionalDivider}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.optionalText}>Endereço de Entrega</Text>
                    <View style={styles.dividerLine} />
                  </View>

                  <InputField
                    label="Telefone / WhatsApp"
                    icon="call-outline"
                    value={telefone}
                    onChangeText={setTelefone}
                    placeholder="(00) 00000-0000"
                    keyboardType="phone-pad"
                  />

                  <View style={styles.rowInputs}>
                    <View style={{flex: 2, marginRight: 8}}>
                      <InputField
                        label="Cidade"
                        icon="business-outline"
                        value={cidade}
                        onChangeText={setCidade}
                        placeholder="Sua cidade"
                      />
                    </View>

                    <View style={{flex: 1, marginLeft: 8}}>
                      <InputField
                        label="UF"
                        icon="map-outline"
                        value={estado}
                        onChangeText={setEstado}
                        placeholder="XX"
                        maxLength={2}
                        autoCapitalize="characters"
                      />
                    </View>
                  </View>
                  
                  <AuthButton
                    title="Finalizar Cadastro"
                    onPress={handleRegister}
                    loading={loading}
                    icon="checkmark-outline"
                    // Gradiente Laranja/Gold da Marca
                    gradientColors={['#F59E0B', '#D97706']}
                  />

                  <SwitchAuthLink
                    mainText="Já tem cadastro?"
                    linkText="Fazer Login"
                    onPress={() => navigation.navigate("Login")}
                  />
                </View>
              </View>

              <View style={styles.footer}>
                <Text style={styles.footerText}>
                  🔒 Seus dados estão protegidos.
                </Text>
              </View>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </ImageBackground>
    </>
  );
}

const styles = StyleSheet.create({
  backgroundImage: {
    flex: 1,
    backgroundColor: '#0A0F1E',
  },
  gradientOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(10, 15, 30, 0.88)",
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 30,
  },
  cardWrapper: {
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: "#FFFFFF", // Card Branco
    borderRadius: 32,
    padding: 24,
    elevation: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 20,
    marginTop: -45, // Efeito de sair do card
  },
  logoBg: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#1E293B",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 4,
    borderColor: "#FFFFFF",
    elevation: 5,
    shadowColor: "#F59E0B",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  logoImage: {
    width: 75,
    height: 75,
  },
  header: {
    alignItems: "center",
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: "#0F172A",
  },
  subtitle: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 4,
  },
  brandText: {
    color: "#F59E0B", // Laranja
    fontWeight: "800",
  },
  form: {
    width: "100%",
  },
  eyeButton: {
    padding: 6,
  },
  optionalDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#E2E8F0",
  },
  optionalText: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  rowInputs: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  footer: {
    marginTop: 20,
    alignItems: "center",
    paddingHorizontal: 20,
  },
  footerText: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
  },
});