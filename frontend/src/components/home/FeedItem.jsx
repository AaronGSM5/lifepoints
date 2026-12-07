import React, { memo, useCallback, useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { router } from "expo-router";

import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useFeedItem } from "@/hooks/useFeedItem";
import useStore from "@/store/useStore";

import FeedImageContainer from "./FeedImageContainer";
import FeedItemActionBar from "./FeedItemActionBar";
import FeedItemFooter from "./FeedItemFooter";
import FeedItemHeader from "./FeedItemHeader";
import FeedItemSkeleton from "./FeedItemSkeleton";
import Separator from "../ui/Separator";

const FeedItem = memo(
  ({
    username,
    badge,
    avatar,
    description,
    image,
    initialLikes = 120,
    id,
    taskName,
    taskId,
    taskPoints,
    createdAt,
    now,
    isLoading
  }) => {
    const MyTheme = useAppTheme();
    const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);

    const myUsername = useStore((state) => state.profile?.username);
    const myName = useStore((state) => state.profile?.name);
    const isOwner = useMemo(() => username === myUsername, [username, myUsername]);
    const avatarName = isOwner ? myName || username : username;
    const { isLiked, likesCount, heartScale, heartOpacity, handleLike, handleShare, handleDoubleTap } = useFeedItem({ initialLikes: initialLikes, username: username, description: description });

    const navigateToProfile = useCallback(() => {
      if (isOwner) {
        router.push("/profile");
        return;
      }
      router.push({
        pathname: `/user/${username}`,
        params: { sourceId: id }
      });
    }, [username, id, isOwner]);

    const handleTaskPress = useCallback(() => router.push(`/task/${taskId}`), [taskId]);

    if (isLoading) return <FeedItemSkeleton styles={styles} />;
    return (
      <>
        <View style={styles.card}>
          <FeedItemHeader
            id={id}
            username={username}
            avatar={avatar}
            avatarName={avatarName}
            badge={badge}
            taskName={taskName}
            taskPoints={taskPoints}
            onPress={navigateToProfile}
            onTaskPress={taskId ? handleTaskPress : undefined}
          />

          {image ? (
            <FeedImageContainer
              image={image}
              heartOpacity={heartOpacity}
              heartScale={heartScale}
              onPress={handleDoubleTap}
            />
          ) : null}
          <FeedItemActionBar
            handleLike={handleLike}
            isLiked={isLiked}
            handleShare={handleShare}
            likesCount={likesCount}
          />
          <FeedItemFooter
            username={username}
            description={description}
            createdAt={createdAt}
            now={now}
            onPress={navigateToProfile}
          />
        </View>
        <Separator />
      </>
    );
  }
);
FeedItem.displayName = "FeedItem";

const getStyles = (theme) =>
  StyleSheet.create({
    card: {
      backgroundColor: theme.surface,
      paddingBottom: Spacing.sm
    }
  });

export default FeedItem;
