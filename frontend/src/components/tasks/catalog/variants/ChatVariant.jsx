import React, { useCallback, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";
import { triggerHaptic } from "@/utils/haptics";

import { categoryTone, pickSuggestion, primaryCategory, taskMinutes } from "../catalogHelpers";
import TaskGlyph from "../TaskGlyph";

const MAX_MESSAGES = 14;

const makeId = (counter) => {
  counter.current += 1;
  return `m${counter.current}`;
};

const append = (prev, ...items) => [...prev, ...items].slice(-MAX_MESSAGES);

// Antwort des Coachs auf eine Schnellantwort: Einleitung und Modus für den nächsten Vorschlag
const REPLIES = {
  another: { mode: "any", lead: "chatLeadAnother" },
  shorter: { mode: "shorter", lead: "chatLeadShorter" },
  more: { mode: "more", lead: "chatLeadMore" }
};

// 33 · Coach-Chat: Ein freundlicher Coach schlägt Tasks im Chat vor. Mit Schnellantworten wie „Kürzer“,
// „Mehr LP“ oder „Was anderes“ lenkt man ihn, „Mach ich!“ legt den Task in Today.
const ChatVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, openTask, track, isTracked } = catalog;
  const counter = useRef(0);

  const [state, setState] = useState(() => {
    const first = pickSuggestion(tasks);
    return {
      current: first,
      seen: first ? [first.id] : [],
      messages: [
        { id: "m_hello", from: "coach", text: "chatGreeting" },
        ...(first ? [{ id: "m_first", from: "coach", task: first }] : [])
      ]
    };
  });
  const { current, messages } = state;

  // Seiteneffekte (Tracken) außerhalb des State-Updaters, damit sie nicht doppelt laufen
  const reply = useCallback(
    (kind) => {
      triggerHaptic();
      const accept = kind === "accept";
      if (accept && state.current) track(state.current);
      const next = pickSuggestion(tasks, {
        seen: state.seen,
        current: state.current,
        mode: accept ? "any" : REPLIES[kind].mode
      });
      setState({
        current: next,
        seen: next ? [...state.seen, next.id] : state.seen,
        messages: append(
          state.messages,
          { id: makeId(counter), from: "me", text: accept ? "chatAccept" : `chatReply.${kind}` },
          { id: makeId(counter), from: "coach", text: accept ? "chatAccepted" : REPLIES[kind].lead },
          ...(next ? [{ id: makeId(counter), from: "coach", task: next }] : [])
        )
      });
    },
    [state, tasks, track]
  );

  const lastTaskMessageId = [...messages].reverse().find((message) => message.task)?.id;

  const renderMessage = ({ item }) => {
    const mine = item.from === "me";
    if (item.task) {
      const { task } = item;
      const tone = categoryTone(primaryCategory(task));
      const latest = item.id === lastTaskMessageId;
      return (
        <View style={styles.coachRow}>
          <View style={styles.avatarSpacer} />
          <Pressable
            onPress={() => openTask(task)}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.taskBubble,
              { borderColor: addOpacity(tone, latest ? 0.8 : 0.3) },
              !latest && styles.old,
              pressed && styles.pressed
            ]}
          >
            <TaskGlyph icon={task.icon} tone={tone} size={44} round />
            <View style={styles.flex}>
              <AppText bold numberOfLines={1}>
                {t(task.title)}
              </AppText>
              <AppText type="caption" numberOfLines={2}>
                {t(task.description)}
              </AppText>
              <AppText type="caption" bold style={{ color: tone }}>
                {task.lifepoints} LP · {t("catalogVariants.minutes", { count: taskMinutes(task) })}
                {isTracked(task) ? ` · ${t("catalogVariants.inToday")}` : ""}
              </AppText>
            </View>
          </Pressable>
        </View>
      );
    }
    return (
      <View style={mine ? styles.meRow : styles.coachRow}>
        {!mine && (
          <View style={styles.avatar}>
            <Icon name="robot" size={16} color={MyTheme.background} outline={false} />
          </View>
        )}
        <View style={[styles.bubble, mine ? styles.meBubble : styles.coachBubble]}>
          <AppText style={mine && styles.meText}>{t(`catalogVariants.${item.text}`)}</AppText>
        </View>
      </View>
    );
  };

  const quickReplies = (
    <View style={styles.replies}>
      {current && (
        <Pressable
          onPress={() => reply("accept")}
          accessibilityRole="button"
          style={[styles.reply, styles.replyPrimary]}
        >
          <AppText type="caption" bold style={styles.replyPrimaryText}>
            {t("catalogVariants.chatAccept")}
          </AppText>
        </Pressable>
      )}
      {Object.keys(REPLIES).map((kind) => (
        <Pressable key={kind} onPress={() => reply(kind)} accessibilityRole="button" style={styles.reply}>
          <AppText type="caption" bold style={styles.replyText}>
            {t(`catalogVariants.chatReply.${kind}`)}
          </AppText>
        </Pressable>
      ))}
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={messages}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      ListFooterComponent={quickReplies}
      contentContainerStyle={styles.content}
      renderItem={renderMessage}
    />
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    content: {
      paddingHorizontal: Spacing.md,
      gap: Spacing.sm
    },
    coachRow: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: Spacing.sm,
      paddingRight: Spacing.xl
    },
    meRow: {
      flexDirection: "row",
      justifyContent: "flex-end",
      paddingLeft: Spacing.xl
    },
    avatar: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.primaryAccent
    },
    avatarSpacer: {
      width: 28
    },
    bubble: {
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.sm + 2,
      borderRadius: Spacing.borderRadius.lg,
      flexShrink: 1
    },
    coachBubble: {
      backgroundColor: addOpacity(theme.primary, 0.9),
      borderBottomLeftRadius: 4,
      borderWidth: 1,
      borderColor: theme.inputBorder
    },
    meBubble: {
      backgroundColor: theme.primaryAccent,
      borderBottomRightRadius: 4
    },
    meText: {
      color: theme.background
    },
    taskBubble: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.md,
      padding: Spacing.md,
      borderRadius: Spacing.borderRadius.lg,
      borderBottomLeftRadius: 4,
      borderWidth: 1.5,
      backgroundColor: addOpacity(theme.primary, 0.9)
    },
    old: {
      opacity: 0.6
    },
    replies: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "flex-end",
      gap: Spacing.sm,
      marginTop: Spacing.md
    },
    reply: {
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.sm,
      borderRadius: Spacing.borderRadius.full,
      borderWidth: 1,
      borderColor: theme.primaryAccent
    },
    replyText: {
      color: theme.primaryAccentText
    },
    replyPrimary: {
      backgroundColor: theme.primaryAccent
    },
    replyPrimaryText: {
      color: theme.background
    },
    flex: {
      flex: 1,
      gap: 2
    },
    pressed: {
      opacity: 0.75
    }
  });

export default ChatVariant;
