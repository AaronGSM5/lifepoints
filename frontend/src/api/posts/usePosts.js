import { useMemo } from "react";

import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { mapPost, toCreatePostBody } from "./postsMappers";
import { createFeedQueryOptions, postsKeys } from "./postsOptions";
import { apiRequest } from "../client/api";
import { uploadImage } from "../media/uploadImage";
import { profileKeys } from "../profile/profileOptions";

// Feed aus GET /feed: alle geladenen Seiten als eine Liste (Reihenfolge des Servers, neueste zuerst).
// poll: ob der Feed nachladen darf, solange ein eigener Post geprüft wird (nur bei sichtbarem Home-Tab)
export const useFeed = ({ poll = true } = {}) => {
  const query = useInfiniteQuery(createFeedQueryOptions({ poll }));
  const posts = useMemo(() => (query.data?.pages || []).flatMap((page) => page.posts), [query.data]);
  return { ...query, posts };
};

// Post erstellen: Bild hochladen (POST /media/uploads + Direkt-Upload), dann POST /posts mit dem erledigten Durchlauf.
// Der neue Post steht sofort oben im Feed (Status "processing", bis der worker das Bild geprüft hat).
export const useCreatePost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: postsKeys.create,
    mutationFn: async ({ image, taskRunId, caption }) => {
      const mediaId = await uploadImage(image, "post");
      return mapPost(
        await apiRequest("/posts", {
          method: "POST",
          body: JSON.stringify(toCreatePostBody({ mediaId, taskRunId, caption }))
        })
      );
    },
    onSuccess: (post) => {
      queryClient.setQueryData(postsKeys.feed, (data) =>
        data?.pages?.length
          ? { ...data, pages: [{ ...data.pages[0], posts: [post, ...data.pages[0].posts] }, ...data.pages.slice(1)] }
          : data
      );
      queryClient.invalidateQueries({ queryKey: postsKeys.feed });
      // Zähler „Posts“ im Profil
      queryClient.invalidateQueries({ queryKey: profileKeys.me });
    }
  });
};
