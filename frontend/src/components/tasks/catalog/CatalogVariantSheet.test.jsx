import { fireEvent, render } from "@testing-library/react-native";

import { CATALOG_VARIANTS } from "./catalogVariants";
import CatalogVariantSheet from "./CatalogVariantSheet";

jest.mock("@/utils/haptics", () => ({ triggerHaptic: jest.fn() }));

describe("CatalogVariantSheet", () => {
  it("lists all 35 variants in three series, marks the active one and reports the selection", async () => {
    const onSelect = jest.fn();
    const { findByText, getAllByRole } = await render(
      <CatalogVariantSheet visible activeKey="bento" onSelect={onSelect} onClose={jest.fn()} />
    );

    await findByText("catalogVariants.sheetTitle");
    const options = getAllByRole("radio");
    expect(CATALOG_VARIANTS).toHaveLength(35);
    expect(options).toHaveLength(35);
    expect(options.filter((option) => option.props.accessibilityState?.selected)).toHaveLength(1);

    await findByText("catalogVariants.series2");
    await findByText("catalogVariants.series3");
    await fireEvent.press(await findByText("catalogVariants.path.name"));
    expect(onSelect).toHaveBeenCalledWith("path");
  });
});
