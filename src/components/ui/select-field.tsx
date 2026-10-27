import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedText } from "@/components/ui/themed-text";
import { MinTouchTarget, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

export type SelectOption = { value: string; label: string };

export type SelectFieldProps = {
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
};

/** Campo de seleção acessível que abre a lista de opções em um modal. */
export function SelectField({
  label,
  value,
  options,
  onChange,
  placeholder = "Selecione",
  error,
  disabled = false,
}: SelectFieldProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const selected = options.find(option => option.value === value);

  function handleSelect(option: SelectOption) {
    onChange(option.value);
    setOpen(false);
  }

  return (
    <View style={styles.container}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? placeholder}`}
        accessibilityHint="Abre a lista de opções"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[
          styles.trigger,
          {
            backgroundColor: theme.backgroundElement,
            borderColor: error ? theme.danger : theme.border,
          },
          disabled && styles.disabled,
        ]}
      >
        <ThemedText
          themeColor={selected ? "text" : "textSecondary"}
          numberOfLines={1}
          style={styles.flex}
        >
          {selected?.label ?? placeholder}
        </ThemedText>
        <MaterialIcons name="expand-more" size={24} color={theme.textSecondary} />
      </Pressable>
      {error ? (
        <ThemedText type="small" themeColor="danger" accessibilityLiveRegion="polite">
          {error}
        </ThemedText>
      ) : null}

      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={[styles.flex, { backgroundColor: theme.background }]}>
          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <ThemedText type="subtitle" style={styles.flex}>
              {label}
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar"
              onPress={() => setOpen(false)}
              style={styles.close}
            >
              <MaterialIcons name="close" size={24} color={theme.text} />
            </Pressable>
          </View>
          <FlatList
            data={options}
            keyExtractor={option => option.value}
            renderItem={({ item }) => {
              const isSelected = item.value === value;
              return (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isSelected }}
                  onPress={() => handleSelect(item)}
                  style={[styles.option, { borderBottomColor: theme.border }]}
                >
                  <ThemedText style={styles.flex}>{item.label}</ThemedText>
                  {isSelected ? (
                    <MaterialIcons name="check" size={22} color={theme.primary} />
                  ) : null}
                </Pressable>
              );
            }}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.one },
  flex: { flex: 1 },
  trigger: {
    minHeight: MinTouchTarget,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
  },
  disabled: { opacity: 0.5 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  close: {
    minWidth: MinTouchTarget,
    minHeight: MinTouchTarget,
    alignItems: "center",
    justifyContent: "center",
  },
  option: {
    minHeight: MinTouchTarget + 8,
    paddingHorizontal: Spacing.three,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
