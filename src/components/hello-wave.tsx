import Animated from 'react-native-reanimated';

export function HelloWave() {
  return (
    <Animated.Text
      style={{
        fontSize: 28,
        lineHeight: 32,
        marginTop: -6,
        // Alterado de Rotação (Aceno) para Escala (Pulso de Hype)
        animationName: {
          '0%': { transform: [{ scale: 1 }] },
          '50%': { transform: [{ scale: 1.25 }] }, // Pulso de destaque
          '100%': { transform: [{ scale: 1 }] },
        },
        animationIterationCount: 4, // Mantido o padrão de repetição
        animationDuration: '800ms', // Ajustado para um pulso mais suave
      }}>
      🔥
    </Animated.Text>
  );
}