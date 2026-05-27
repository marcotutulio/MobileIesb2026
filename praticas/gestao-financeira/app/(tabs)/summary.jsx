import { useContext, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Svg, { G, Path, Circle, Text as SvgText } from "react-native-svg";
import { MoneyContext } from "../../contexts/GlobalState";
import SummaryItem from "../../components/SummaryItem";
import { globalStyles } from "../../styles/globalStyles";
import { colors } from "../../constants/colors";

const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

function PieChart({ data }) {
  const size = 300;
  const cx = size / 2;
  const cy = size / 2;
  const r = 90;
  const total = data.reduce((s, d) => s + d.value, 0);
  if (total === 0) return null;

  let startAngle = -Math.PI / 2;
  const slices = data.map((d) => {
    const angle = (d.value / total) * 2 * Math.PI;
    const endAngle = startAngle + angle;
    const x1 = cx + r * Math.cos(startAngle);
    const y1 = cy + r * Math.sin(startAngle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);
    const largeArc = angle > Math.PI ? 1 : 0;
    const path = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
    startAngle = endAngle;
    return { ...d, path };
  });

  return (
    <View>
      {/* Gráfico pizza */}
      <Svg width={size} height={size}>
        <G>
          {slices.map((s, i) => (
            <Path key={i} d={s.path} fill={s.color} stroke="#fff" strokeWidth={2} />
          ))}
        </G>
      </Svg>

      {/* Legendas abaixo do gráfico */}
      <View style={legendStyles.container}>
        {data.map((d, i) => (
          <View key={i} style={legendStyles.row}>
            <View style={[legendStyles.dot, { backgroundColor: d.color }]} />
            <Text style={legendStyles.name}>{d.name}</Text>
            <Text style={legendStyles.value}>
              {d.value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const legendStyles = StyleSheet.create({
  container: {
    marginTop: 8,
    paddingHorizontal: 16,
    gap: 6,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  name: {
    flex: 1,
    fontSize: 13,
    color: colors.primaryText,
  },
  value: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.primaryText,
  },
});

export default function Summary() {
  const { transactions, categories, loading } = useContext(MoneyContext);

  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());

  const filtered = transactions.filter((t) => {
    const d = new Date(t.date);
    return d.getMonth() === selectedMonth && d.getFullYear() === selectedYear;
  });

  const { totalsById, balance, chartData } = useMemo(() => {
    const acc = {};
    let saldo = 0;
    for (const c of categories) acc[c.id] = 0;
    for (const t of filtered) {
      const numericValue = Number(t.value);
      if (acc[t.categoryId] !== undefined) {
        acc[t.categoryId] += numericValue;
      }
      const cat = t.category ?? categories.find((c) => c.id === t.categoryId);
      if (cat?.isIncome) {
        saldo += numericValue;
      } else {
        saldo -= numericValue;
      }
    }

    const chart = categories
      .filter((c) => acc[c.id] > 0)
      .map((c) => ({
        name: c.displayName,
        value: acc[c.id],
        color: c.background,
      }));

    return { totalsById: acc, balance: saldo, chartData: chart };
  }, [filtered, categories]);

  if (loading && categories.length === 0) {
    return (
      <View style={[globalStyles.screenContainer, styles.center]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const balanceStyle =
    balance >= 0 ? globalStyles.positiveText : globalStyles.negativeText;

  return (
    <View style={globalStyles.screenContainer}>
      <View style={styles.filterRow}>
        <TouchableOpacity
          onPress={() => {
            if (selectedMonth === 0) {
              setSelectedMonth(11);
              setSelectedYear(selectedYear - 1);
            } else {
              setSelectedMonth(selectedMonth - 1);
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
              setSelectedYear(selectedYear + 1);
            } else {
              setSelectedMonth(selectedMonth + 1);
            }
          }}
          style={styles.arrow}
        >
          <Text style={styles.arrowText}>{">"}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={globalStyles.content}>
        {chartData.length > 0 ? (
          <View style={styles.chartContainer}>
            <PieChart data={chartData} />
          </View>
        ) : (
          <Text style={[globalStyles.secondaryText, { textAlign: "center", marginVertical: 16 }]}>
            Nenhuma transação em {MONTHS[selectedMonth]} {selectedYear}.
          </Text>
        )}

        <View style={globalStyles.line} />

        {categories.map((category) => (
          <SummaryItem
            key={category.id}
            category={category}
            value={totalsById[category.id] ?? 0}
          />
        ))}

        <View style={globalStyles.line} />
        <View style={styles.balance}>
          <Text style={styles.balanceText}>Saldo</Text>
          <Text style={balanceStyle}>
            {balance.toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  balance: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  balanceText: {
    fontSize: 18,
    color: colors.primaryText,
    fontWeight: "800",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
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
  arrow: {
    padding: 8,
  },
  arrowText: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.primary,
  },
  chartContainer: {
    alignItems: "center",
    marginVertical: 8,
  },
});
