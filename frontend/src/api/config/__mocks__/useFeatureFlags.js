/* global jest */
// Globaler Test-Mock (siehe jest.setup.js): alle Features an, damit Screen-Tests
// keinen QueryClient brauchen. Einzelne Tests können das per mockImplementation überschreiben.
const isEnabled = () => true;

export const useFeatureFlags = jest.fn(() => ({ features: {}, isEnabled, isLoading: false, isError: false }));

export const useFeature = jest.fn(() => true);
