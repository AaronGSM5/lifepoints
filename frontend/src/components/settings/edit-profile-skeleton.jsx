import { View } from "react-native";

import AppSkeleton from "@/components/ui/AppSkeleton";
import { Radius } from "@/constants/Radius";

const EditProfileSkeleton = ({ styles }) => {
  return (
    <>
      <View style={styles.inputSkeleton}>
        <AppSkeleton height={56} radius={Radius.md} />
      </View>
      <View style={styles.inputSkeleton}>
        <AppSkeleton height={56} radius={Radius.md} />
      </View>
      <View style={styles.inputSkeleton}>
        <AppSkeleton height={100} radius={Radius.md} />
      </View>
    </>
  );
};

export default EditProfileSkeleton;
