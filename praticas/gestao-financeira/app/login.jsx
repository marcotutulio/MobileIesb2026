import { useContext, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import { MoneyContext } from "../contexts/GlobalState";

const USERS = [
  { username: "admin", password: "1234", name: "Administrador" },
];

export default function Login() {
  const router = useRouter();
  const { login } = useContext(MoneyContext);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleLogin = () => {
    setError("");
    const user = USERS.find(
      (u) => u.username === username && u.password === password
    );
    if (!user) {
      setError("Usuário ou senha inválidos.");
      return;
    }
    login({ username: user.username, name: user.name });
    router.replace("/(tabs)");
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Gestão Financeira</Text>
      <input
        style={inputStyle}
        placeholder="Usuário"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
      />
      <input
        style={inputStyle}
        placeholder="Senha"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <TouchableOpacity style={styles.button} onPress={handleLogin}>
        <Text style={styles.buttonText}>Entrar</Text>
      </TouchableOpacity>
    </View>
  );
}

const inputStyle = {
  width: "100%",
  padding: "12px",
  fontSize: "16px",
  borderRadius: "8px",
  border: "1px solid #B1B1B1",
  backgroundColor: "#F5F5F5",
  marginBottom: "8px",
  boxSizing: "border-box",
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#37BF81",
    marginBottom: 16,
  },
  button: {
    backgroundColor: "#37BF81",
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 8,
    width: "100%",
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 16,
  },
  error: {
    color: "#DA5567",
    fontSize: 14,
  },
});
