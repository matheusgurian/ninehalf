import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { sendPasswordResetEmail, signInWithEmailAndPassword } from "firebase/auth";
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
  Vibration,
  View
} from "react-native";
import { RootStackParamList } from "../../../app/(tabs)/index";
import { AuthButton, InputField, SwitchAuthLink } from "../../components/common/AuthUI";
import { auth } from "../../services/connectionFirebase";

type NavigationProps = StackNavigationProp<RootStackParamList, "Login">;

export default function LoginScreen() {
  const navigation = useNavigation<NavigationProps>();
  
  // Estados do Formulário
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({
    email: false,
    senha: false
  });

  // Animações
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(0.98)).current;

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
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const validateFields = () => {
    const newErrors = {
      email: !email.trim(),
      senha: !senha.trim()
    };
    
    setErrors(newErrors);
    return !newErrors.email && !newErrors.senha;
  };

  const handleLogin = async () => {
    if (!validateFields()) {
      if (Platform.OS !== 'web') Vibration.vibrate(50); // Feedback de erro
      Alert.alert("Atenção", "Por favor, preencha seu e-mail e senha.");
      return;
    }
    
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, senha);
      // A navegação é automática via listener no index.tsx (onAuthStateChanged)
    } catch (error: any) {
      let msg = "Verifique suas credenciais e tente novamente.";
      if (error.code === 'auth/invalid-email') msg = "Formato de e-mail inválido.";
      if (error.code === 'auth/user-not-found') msg = "Usuário não encontrado.";
      if (error.code === 'auth/wrong-password') msg = "Senha incorreta.";
      if (error.code === 'auth/too-many-requests') msg = "Muitas tentativas. Tente mais tarde.";
      
      Alert.alert("Falha no Acesso", msg);
    } finally {
      setLoading(false);
    }
  };

  // Funcionalidade Real de Recuperação de Senha
  const handleForgotPassword = async () => {
    if (!email.trim()) {
      Alert.alert("Recuperação de Senha", "Por favor, digite seu e-mail no campo acima para receber o link de redefinição.");
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email);
      Alert.alert(
        "E-mail Enviado", 
        `Um link para redefinir sua senha foi enviado para ${email}. Verifique sua caixa de entrada ou spam.`
      );
    } catch (error: any) {
      let msg = "Não foi possível enviar o e-mail.";
      if (error.code === 'auth/user-not-found') msg = "Não existe conta cadastrada com este e-mail.";
      if (error.code === 'auth/invalid-email') msg = "E-mail inválido.";
      Alert.alert("Erro", msg);
    }
  };

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <ImageBackground 
        source={require('../../../assets/images/logo.jpg')}
        style={styles.backgroundImage}
        resizeMode="cover"
        blurRadius={10}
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
                  transform: [
                    { translateY: slideAnim },
                    { scale: scaleAnim }
                  ],
                }
              ]}
            >
              <View style={styles.card}>
                
                {/* Identidade Visual Nine Half */}
                <View style={styles.logoContainer}>
                  <View style={styles.logoBg}>
                    <Ionicons name="footsteps" size={32} color="#F59E0B" />
                  </View>
                </View>

                <View style={styles.header}>
                  <Text style={styles.title}>Bem-vindo de volta!</Text>
                  <Text style={styles.subtitle}>
                    Acesse o clube <Text style={styles.brandText}>Nine Half</Text>
                  </Text>
                </View>

                <View style={styles.form}>
                  
                  <InputField
                    label="E-mail de Acesso"
                    icon="mail-outline"
                    value={email}
                    onChangeText={setEmail}
                    placeholder="seu@email.com"
                    keyboardType="email-address"
                    error={errors.email}
                    errorMessage="E-mail obrigatório"
                    autoCapitalize="none"
                  />

                  <InputField
                    label="Sua Senha"
                    icon="lock-closed-outline"
                    value={senha}
                    onChangeText={setSenha}
                    placeholder="••••••"
                    secureTextEntry={!showPassword}
                    error={errors.senha}
                    errorMessage="Senha obrigatória"
                  >
                    <Pressable onPress={() => setShowPassword(!showPassword)} style={styles.eyeButton}>
                        <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={22} color="#94A3B8" />
                    </Pressable>
                  </InputField>

                  <Pressable 
                    style={styles.forgotPassword}
                    onPress={handleForgotPassword}
                    hitSlop={10}
                  >
                    <Text style={styles.forgotPasswordText}>Esqueceu sua senha?</Text>
                  </Pressable>

                  <AuthButton
                    title="Entrar no Hub"
                    onPress={handleLogin}
                    loading={loading}
                    icon="arrow-forward-outline"
                    gradientColors={['#F59E0B', '#D97706']} 
                  />

                  <SwitchAuthLink
                    mainText="Ainda não é membro?"
                    linkText="Criar conta"
                    onPress={() => navigation.navigate("Register")}
                  />
                </View>
              </View>

              <View style={styles.footer}>
                <Text style={styles.footerText}>
                  🔒 Acesso seguro • 9 ½ Sneaker Store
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
    backgroundColor: "rgba(10, 15, 30, 0.85)",
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  cardWrapper: {
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: "#FFFFFF", // Mantido branco para contraste limpo nos inputs
    borderRadius: 32,
    padding: 28,
    elevation: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 24,
    marginTop: -50,
  },
  logoBg: {
    width: 80,
    height: 80,
    borderRadius: 40,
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
  header: {
    alignItems: "center",
    marginBottom: 28,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: "#64748B",
  },
  brandText: {
    color: "#F59E0B",
    fontWeight: "800",
  },
  form: {
    width: "100%",
  },
  eyeButton: {
    padding: 8,
  },
  forgotPassword: {
    alignSelf: "flex-end",
    marginBottom: 24,
    marginTop: 4,
  },
  forgotPasswordText: {
    color: "#F59E0B",
    fontSize: 13,
    fontWeight: "700",
  },
  footer: {
    marginTop: 24,
    alignItems: "center",
  },
  footerText: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
});