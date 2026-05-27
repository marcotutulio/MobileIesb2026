import { useContext, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { MoneyContext } from "../../contexts/GlobalState";
import TransactionItem from "../../components/TransactionItem";
import { globalStyles } from "../../styles/globalStyles";
import { colors } from "../../constants/colors";

const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

export default function Transactions() {
  const {
    user,
    transactions,
    categories,
    loading,
    error,
    refresh,
    updateTransaction,
    removeTransaction,
  } = useContext(MoneyContext);

  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());

  // ── Estado do modal ─────────────────────────────────────────────────────
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false); // só usado no web
  const [errorMsg, setErrorMsg] = useState("");

  // Campos editáveis
  const [editDescription, setEditDescription] = useState("");
  const [editValue, setEditValue] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editCategoryId, setEditCategoryId] = useState("");

  // ── Filtro de mês/ano ───────────────────────────────────────────────────
  const filtered = transactions.filter((t) => {
    const d = new Date(t.date);
    return d.getMonth() === selectedMonth && d.getFullYear() === selectedYear;
  });

  // ── Abre o modal ─────────────────────────────────────────────────────────
  const handleLongPress = (item) => {
    setSelectedItem(item);
    setEditDescription(item.description);
    setEditValue(String(item.value));
    const d = new Date(item.date);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    setEditDate(`${yyyy}-${mm}-${dd}`);
    setEditCategoryId(item.category?.id ?? item.categoryId ?? "");
    setConfirmDelete(false);
    setErrorMsg("");
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setSelectedItem(null);
    setConfirmDelete(false);
    setErrorMsg("");
  };

  // ── Salva edição ──────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!editDescription.trim()) {
      setErrorMsg("A descrição não pode ser vazia.");
      return;
    }
    const numValue = parseFloat(editValue.replace(",", "."));
    if (isNaN(numValue) || numValue <= 0) {
      setErrorMsg("Informe um valor numérico positivo.");
      return;
    }
    if (!editDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
      setErrorMsg("Use o formato AAAA-MM-DD.");
      return;
    }
    setErrorMsg("");
    setSaving(true);
    try {
      await updateTransaction(selectedItem.id, {
        description: editDescription.trim(),
        value: numValue,
        date: editDate,
        categoryId: editCategoryId,
      });
      closeModal();
    } catch (e) {
      setErrorMsg(e.message ?? "Erro ao salvar. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  // ── Exclusão — Alert nativo no mobile, confirmação inline no web ──────────
  const handleDelete = () => {
    if (Platform.OS === "web") {
      // No navegador o Alert não funciona, usa tela de confirmação inline
      setConfirmDelete(true);
    } else {
      // No Android/iOS usa o Alert nativo
      Alert.alert(
        "Excluir transação",
        `Deseja excluir "${selectedItem?.description}"? Esta ação não pode ser desfeita.`,
        [
          { text: "Cancelar", style: "cancel" },
          {
            text: "Excluir",
            style: "destructive",
            onPress: handleDeleteConfirmed,
          },
        ],
        { cancelable: true }
      );
    }
  };

  const handleDeleteConfirmed = async () => {
    setSaving(true);
    try {
      await removeTransaction(selectedItem.id);
      closeModal();
    } catch (e) {
      setErrorMsg(e.message ?? "Erro ao excluir. Tente novamente.");
      setConfirmDelete(false);
    } finally {
      setSaving(false);
    }
  };

  // ── Loading / erro ────────────────────────────────────────────────────────
  if (loading && transactions.length === 0) {
    return (
      <View style={[globalStyles.screenContainer, styles.center]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={globalStyles.secondaryText}>Carregando transações...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[globalStyles.screenContainer, styles.center]}>
        <Text style={globalStyles.primaryText}>Não foi possível carregar.</Text>
        <Text style={globalStyles.secondaryText}>{error}</Text>
        <TouchableOpacity onPress={refresh} style={styles.retry}>
          <Text style={styles.retryText}>Tentar novamente</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <View style={globalStyles.screenContainer}>
      {user?.name ? (
        <Text style={styles.welcome}>{"Olá, " + user?.name + "!"}</Text>
      ) : null}

      {/* Filtro de mês/ano */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          onPress={() => {
            if (selectedMonth === 0) {
              setSelectedMonth(11);
              setSelectedYear((y) => y - 1);
            } else {
              setSelectedMonth((m) => m - 1);
            }
          }}
          style={styles.arrow}
        >
          <Text style={styles.arrowText}>{"<"}</Text>
        </TouchableOpacity>

        <Text style={styles.filterLabel}>
          {MONTHS[selectedMonth]} {selectedYear}
        </Text>

        <TouchableOpacity
          onPress={() => {
            if (selectedMonth === 11) {
              setSelectedMonth(0);
              setSelectedYear((y) => y + 1);
            } else {
              setSelectedMonth((m) => m + 1);
            }
          }}
          style={styles.arrow}
        >
          <Text style={styles.arrowText}>{">"}</Text>
        </TouchableOpacity>
      </View>

      {/* Lista */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            onLongPress={() => handleLongPress(item)}
            activeOpacity={0.7}
            delayLongPress={400}
          >
            <TransactionItem {...item} />
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <Text style={[globalStyles.secondaryText, styles.emptyText]}>
            Nenhuma transação em {MONTHS[selectedMonth]} {selectedYear}.
          </Text>
        }
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={refresh} />
        }
        contentContainerStyle={styles.listContent}
      />

      {/* ── Modal ────────────────────────────────────────────────────────── */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeModal}
      >
        <View style={styles.overlay}>
          <View style={styles.modalPanel}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* ── Tela de confirmação de exclusão (só no web) ── */}
              {confirmDelete ? (
                <View>
                  <Text style={styles.modalTitle}>Excluir transação?</Text>
                  <Text style={styles.modalHint}>
                    Tem certeza que deseja excluir{" "}
                    <Text style={{ fontWeight: "700" }}>
                      &quot;{selectedItem?.description}&quot;
                    </Text>
                    ? Esta ação não pode ser desfeita.
                  </Text>

                  {errorMsg ? (
                    <Text style={styles.errorMsg}>{errorMsg}</Text>
                  ) : null}

                  <View style={styles.buttonRow}>
                    <TouchableOpacity
                      style={[styles.btn, styles.btnBack]}
                      onPress={() => setConfirmDelete(false)}
                      disabled={saving}
                    >
                      <Text style={styles.btnBackText}>Voltar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.btn, styles.btnDeleteConfirm, saving && styles.btnDisabled]}
                      onPress={handleDeleteConfirmed}
                      disabled={saving}
                    >
                      <Text style={styles.btnDeleteConfirmText}>
                        {saving ? "Excluindo..." : "Sim, excluir"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                /* ── Tela de edição ── */
                <View>
                  <Text style={styles.modalTitle}>Editar transação</Text>
                  <Text style={styles.modalHint}>
                    Edite os campos abaixo e toque em Salvar.
                  </Text>

                  {errorMsg ? (
                    <Text style={styles.errorMsg}>{errorMsg}</Text>
                  ) : null}

                  <Text style={styles.label}>Descrição</Text>
                  <TextInput
                    style={styles.input}
                    value={editDescription}
                    onChangeText={setEditDescription}
                    placeholder="Ex.: Aluguel"
                    placeholderTextColor={colors.secondaryText}
                  />

                  <Text style={styles.label}>Valor (R$)</Text>
                  <TextInput
                    style={styles.input}
                    value={editValue}
                    onChangeText={setEditValue}
                    placeholder="Ex.: 1500.00"
                    placeholderTextColor={colors.secondaryText}
                    keyboardType="decimal-pad"
                  />

                  <Text style={styles.label}>Data (AAAA-MM-DD)</Text>
                  <TextInput
                    style={styles.input}
                    value={editDate}
                    onChangeText={setEditDate}
                    placeholder="Ex.: 2026-04-29"
                    placeholderTextColor={colors.secondaryText}
                    keyboardType="numbers-and-punctuation"
                  />

                  <Text style={styles.label}>Categoria</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.categoryScroll}
                  >
                    {categories.map((cat) => {
                      const selected = cat.id === editCategoryId;
                      return (
                        <TouchableOpacity
                          key={cat.id}
                          onPress={() => setEditCategoryId(cat.id)}
                          style={[
                            styles.categoryChip,
                            { backgroundColor: cat.background },
                            selected && styles.categoryChipSelected,
                          ]}
                        >
                          <Text style={styles.categoryChipText}>
                            {cat.displayName}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>

                  <View style={styles.buttonRow}>
                    <TouchableOpacity
                      style={[styles.btn, styles.btnDelete]}
                      onPress={handleDelete}
                      disabled={saving}
                    >
                      <Text style={styles.btnDeleteText}>Excluir</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.btn, styles.btnSave, saving && styles.btnDisabled]}
                      onPress={handleSave}
                      disabled={saving}
                    >
                      <Text style={styles.btnSaveText}>
                        {saving ? "Salvando..." : "Salvar"}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity onPress={closeModal} style={styles.btnCancelWrap}>
                    <Text style={styles.btnCancelText}>Cancelar</Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: 12,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 24,
  },
  emptyText: {
    textAlign: "center",
    marginTop: 40,
  },
  retry: {
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.primary,
    borderRadius: 8,
  },
  retryText: {
    color: colors.primaryContrast,
    fontWeight: "600",
  },
  welcome: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.primaryText,
    padding: 16,
  },
  filterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 8,
    backgroundColor: colors.background,
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.primaryText,
  },
  arrow: { padding: 8 },
  arrowText: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.primary,
  },

  // ── Modal ───────────────────────────────────────────────────────────────
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalPanel: {
    backgroundColor: colors.background ?? "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    maxHeight: "85%",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.primaryText,
    marginBottom: 4,
  },
  modalHint: {
    fontSize: 13,
    color: colors.secondaryText,
    marginBottom: 16,
  },
  errorMsg: {
    color: "#dc2626",
    fontSize: 13,
    marginBottom: 8,
    fontWeight: "600",
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.secondaryText,
    marginBottom: 4,
    marginTop: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border ?? "#ddd",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.primaryText,
    backgroundColor: colors.cardBackground ?? "#f9f9f9",
  },
  categoryScroll: {
    marginTop: 4,
    marginBottom: 4,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    marginRight: 8,
    opacity: 0.7,
  },
  categoryChipSelected: {
    opacity: 1,
    borderWidth: 2,
    borderColor: colors.primaryText,
  },
  categoryChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#fff",
  },
  buttonRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 24,
  },
  btn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  btnDelete: {
    backgroundColor: "#fee2e2",
    borderWidth: 1,
    borderColor: "#fca5a5",
  },
  btnDeleteText: {
    color: "#dc2626",
    fontWeight: "700",
    fontSize: 15,
  },
  btnDeleteConfirm: {
    backgroundColor: "#dc2626",
  },
  btnDeleteConfirmText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
  btnSave: {
    backgroundColor: colors.primary,
  },
  btnSaveText: {
    color: colors.primaryContrast ?? "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  btnBack: {
    backgroundColor: colors.cardBackground ?? "#f3f4f6",
    borderWidth: 1,
    borderColor: colors.border ?? "#ddd",
  },
  btnBackText: {
    color: colors.primaryText,
    fontWeight: "600",
    fontSize: 15,
  },
  btnCancelWrap: {
    marginTop: 12,
    alignItems: "center",
    paddingVertical: 10,
  },
  btnCancelText: {
    color: colors.secondaryText,
    fontSize: 14,
  },
});
