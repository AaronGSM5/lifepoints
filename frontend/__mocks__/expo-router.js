/* global jest */
const mockReplace = jest.fn();
const mockPush = jest.fn();
const mockBack = jest.fn();
const mockDismissAll = jest.fn();
const mockCanGoBack = jest.fn(() => true);
const mockUsePathname = jest.fn(() => "/");
const mockUseLocalSearchParams = jest.fn(() => ({}));

module.exports = {
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    back: mockBack,
    canGoBack: mockCanGoBack,
    dismissAll: mockDismissAll,
  }),
  router: {
    replace: mockReplace,
    push: mockPush,
    back: mockBack,
    canGoBack: mockCanGoBack,
    dismissAll: mockDismissAll,
  },
  usePathname: mockUsePathname,
  useLocalSearchParams: mockUseLocalSearchParams,
  Stack: {
    Screen: () => null,
  },
};