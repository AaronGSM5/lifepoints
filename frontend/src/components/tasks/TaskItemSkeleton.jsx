import { View } from "react-native";

import { Radius } from "@/constants/Radius";

import AppSkeleton from "../ui/AppSkeleton";
import BaseCard from "../ui/BaseCard";

const TaskItemSkeleton = ({ styles }) => {
  return (
    <BaseCard style={styles.container}>
      <View style={styles.headerRow}>
        <AppSkeleton width={20} height={20} radius="round" />
        <AppSkeleton width={50} height={16} radius={Radius.xs} />
      </View>
      <View style={styles.contentRow}>
        <AppSkeleton width="60%" height={22} radius={Radius.xs} />
        <AppSkeleton height={14} radius={Radius.xs} />
        <AppSkeleton width="80%" height={14} radius={Radius.xs} />
      </View>
    </BaseCard>
  );
};

export default TaskItemSkeleton;
