// Pass to Vitest explicitly. Never source local provider or account settings.
export default { envDir: false, envPrefix: 'KARKA_TEST_PUBLIC_ONLY_', test: { isolate: true } }
