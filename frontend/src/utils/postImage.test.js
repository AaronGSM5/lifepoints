import { Platform } from "react-native";

import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as MediaLibrary from "expo-media-library/legacy";

import { POST_IMAGE_MAX_SIZE, POST_IMAGE_QUALITY, resolvePostImage } from "./postImage";

jest.mock("expo-media-library/legacy", () => ({ getAssetInfoAsync: jest.fn() }));

// Native Teile von expo-image-manipulator: Kontext → renderAsync → ImageRef → saveAsync
const mockContext = { renderAsync: jest.fn(), release: jest.fn() };
const mockImageRef = { saveAsync: jest.fn(), release: jest.fn() };
jest.mock("expo-image-manipulator", () => ({
  ImageManipulator: { manipulate: jest.fn(() => mockContext) },
  SaveFormat: { JPEG: "jpeg", PNG: "png", WEBP: "webp" }
}));

const SAVED = { uri: "file:///cache/ImageManipulator/abc.jpg", width: 1536, height: 2048 };

describe("resolvePostImage", () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    jest.clearAllMocks();
    Platform.OS = "ios";
    mockContext.renderAsync.mockResolvedValue(mockImageRef);
    mockImageRef.saveAsync.mockResolvedValue(SAVED);
  });

  afterEach(() => {
    Platform.OS = originalOS;
  });

  // Deckt ab: Ticket 259, HEIC vom iPhone wird vor dem Upload zu JPEG (das Backend nimmt nur JPG, PNG, WebP).
  // Ablauf: Galerie-Foto mit ph://-URI → localUri .HEIC → verkleinert dekodiert, als JPEG gespeichert.
  it("converts a HEIC gallery photo to a resized JPEG", async () => {
    MediaLibrary.getAssetInfoAsync.mockResolvedValue({ localUri: "file:///var/mobile/IMG_0001.HEIC" });

    const result = await resolvePostImage({
      id: "p1",
      uri: "ph://p1",
      width: 3024,
      height: 4032,
      mimeType: "image/heic",
      fileSize: 3_500_000
    });

    expect(MediaLibrary.getAssetInfoAsync).toHaveBeenCalledWith("p1");
    expect(ImageManipulator.manipulate).toHaveBeenCalledWith("file:///var/mobile/IMG_0001.HEIC", {
      maxWidth: POST_IMAGE_MAX_SIZE,
      maxHeight: POST_IMAGE_MAX_SIZE
    });
    expect(mockImageRef.saveAsync).toHaveBeenCalledWith({ format: SaveFormat.JPEG, compress: POST_IMAGE_QUALITY });
    // fileSize des Originals passt nicht zur neuen Datei und fällt weg
    expect(result).toEqual({ id: "p1", uri: SAVED.uri, width: 1536, height: 2048, mimeType: "image/jpeg" });
  });

  // Deckt ab: Auch JPG aus der Galerie geht denselben Weg (einheitliches Format und kleine Uploads).
  it("re-encodes a JPG gallery photo the same way", async () => {
    MediaLibrary.getAssetInfoAsync.mockResolvedValue({ localUri: "file:///var/mobile/IMG_0002.JPG" });

    const result = await resolvePostImage({ id: "p2", uri: "ph://p2", width: 1080, height: 1350 });

    expect(ImageManipulator.manipulate).toHaveBeenCalledWith("file:///var/mobile/IMG_0002.JPG", expect.any(Object));
    expect(result).toEqual(expect.objectContaining({ uri: SAVED.uri, mimeType: "image/jpeg" }));
  });

  // Deckt ab: Ohne localUri (z. B. Android, wo uri schon file:// ist) wird die uri des Galerie-Fotos genommen.
  it("falls back to the asset uri without a localUri", async () => {
    Platform.OS = "android";
    MediaLibrary.getAssetInfoAsync.mockResolvedValue({});

    await resolvePostImage({ id: "p3", uri: "file:///storage/DCIM/IMG_0003.heic", width: 4000, height: 3000 });

    expect(ImageManipulator.manipulate).toHaveBeenCalledWith("file:///storage/DCIM/IMG_0003.heic", expect.any(Object));
  });

  // Deckt ab: Native Bilddaten werden freigegeben, auch wenn das Umwandeln scheitert; der Fehler geht an den Screen.
  it("releases the native image and rethrows when saving fails", async () => {
    MediaLibrary.getAssetInfoAsync.mockResolvedValue({ localUri: "file:///var/mobile/IMG_0004.HEIC" });
    mockImageRef.saveAsync.mockRejectedValue(new Error("save failed"));

    await expect(resolvePostImage({ id: "p4", uri: "ph://p4" })).rejects.toThrow("save failed");
    expect(mockImageRef.release).toHaveBeenCalled();
    expect(mockContext.release).toHaveBeenCalled();
  });

  // Deckt ab: Bilder aus dem System-Dateidialog (ohne id) liefert der Picker schon als JPEG; sie bleiben unverändert.
  it("keeps images from the system picker unchanged", async () => {
    const media = { uri: "file:///picker/a.jpg", width: 1080, height: 1350, mimeType: "image/jpeg", fileSize: 2048 };

    await expect(resolvePostImage(media)).resolves.toBe(media);
    expect(MediaLibrary.getAssetInfoAsync).not.toHaveBeenCalled();
    expect(ImageManipulator.manipulate).not.toHaveBeenCalled();
  });

  // Deckt ab: Im Web gibt es keine Galerie und keine Umwandlung.
  it("keeps images unchanged on the web", async () => {
    Platform.OS = "web";
    const media = { id: "w1", uri: "blob:http://localhost/abc" };

    await expect(resolvePostImage(media)).resolves.toBe(media);
    expect(ImageManipulator.manipulate).not.toHaveBeenCalled();
  });
});
