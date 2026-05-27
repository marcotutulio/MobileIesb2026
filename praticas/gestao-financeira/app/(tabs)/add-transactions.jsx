import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { useContext, useMemo, useRef, useState } from "react";
import { globalStyles } from "../../styles/globalStyles";
import Button from "../../components/Button";
import DescriptionInput from "../../components/DescriptionInput";
import CurrencyInput from "../../components/CurrencyInput";
import DatePicker from "../../components/DatePicker";
import CategoryPicker from "../../components/CategoryPicker";
import { MoneyContext } from "../../contexts/GlobalState";
import { colors } from "../../constants/colors";

export default function AddTransactions() {
  const { categories, loading, addTransaction } = useContext(MoneyContext);
  const valueInputRef = useRef();

  const defaultCategoryId = useMemo(() => {
    if (categories.length === 0) return "";
    const income = categories.find((c) => c.isIncome);
    return income ? income.id : categories[0].id;
  }, [categories]);

  const buildInitialForm = () => ({
    description: "",
    value: 0,
    date: new Date(),
    categoryId: defaultCategoryId,
  });

  const [form, setForm] = useState(buildInitialForm);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  if (!form.categoryId && defaultCategoryId) {
    setForm((prev) => ({ ...prev, categoryId: defaultCategoryId }));
  }

  const notify = (title, message) => {
    if (Platform.OS === "web") {
      // No web usa mensagem inline em vez de Alert
      setErrorMsg(message ? `${title} ${message}` : title);
    } else {
      Alert.alert(title, message);
    }
  };

  const handleAdd = async () => {
    setErrorMsg("");
    setSuccessMsg("");

    if (!form.description.trim()) {
      notify("Informe a descrição.");
      return;
    }
    if (!form.value || form.value <= 0) {
      notify("Informe um valor maior que zero.");
      return;
    }
    if (!form.categoryId) {
      notify("Selecione uma categoria.");
      return;
    }

    setSubmitting(true);
    try {
      await addTransaction({
        description: form.description.trim(),
        value: form.value,
        date: form.date,
        categoryId: form.categoryId,
      });
      setForm(buildInitialForm());
      if (Platform.OS === "web") {
        setSuccessMsg("Transação adicionada com sucesso!");
        setTimeout(() => setSuccessMsg(""), 3000);
      } else {
        Alert.alert("Transação adicionada com sucesso!");
      }
    } catch (e) {
      notify("Erro ao salvar", e.message ?? "Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={[globalStyles.screenContainer, styles.center]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={globalStyles.secondaryText}>Carregando categorias...</Text>
      </View>
    );
  }

  if (categories.length === 0) {
    return (
      <View style={[globalStyles.screenContainer, styles.center]}>
        <Text style={globalStyles.primaryText}>
          Nenhuma categoria cadastrada.
        </Text>
        <Text style={globalStyles.secondaryText}>
          Vá até a aba &quot;Categorias&quot; para criar a primeira.
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={globalStyles.screenContainer}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ScrollView style={globalStyles.content}>
          <View style={styles.form}>
            {/* Mensagem de erro inline (web) */}
            {errorMsg ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {/* Mensagem de sucesso inline (web) */}
            {successMsg ? (
              <View style={styles.successBox}>
                <Text style={styles.successText}>{successMsg}</Text>
              </View>
            ) : null}

            <DescriptionInput
              form={form}
              setForm={setForm}
              valueInputRef={valueInputRef}
            />
            <CurrencyInput
              form={form}
              setForm={setForm}
              valueInputRef={valueInputRef}
            />
            <DatePicker form={form} setForm={setForm} />
            <CategoryPicker
              form={form}
              setForm={setForm}
              categories={categories}
            />
          </View>
          <Button onPress={handleAdd} disabled={submitting}>
            {submitting ? "Salvando..." : "Adicionar"}
          </Button>
        </ScrollView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 12,
    marginBottom: 40,
    marginTop: 10,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 24,
  },
  errorBox: {
    backgroundColor: "#fee2e2",
    borderWidth: 1,
    borderColor: "#fca5a5",
    borderRadius: 10,
    padding: 12,
  },
  errorText: {
    color: "#dc2626",
    fontWeight: "600",
    fontSize: 14,
  },
  successBox: {
    backgroundColor: "#dcfce7",
    borderWidth: 1,
    borderColor: "#86efac",
    borderRadius: 10,
    padding: 12,
  },
  successText: {
    color: "#16a34a",
    fontWeight: "600",
    fontSize: 14,
  },
});
