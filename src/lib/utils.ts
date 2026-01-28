import { headers } from 'next/headers';

export async function getDeterministicNow(): Promise<number> {
    const isTestMode = process.env.TEST_MODE === '1';
    if (isTestMode) {
        try {
            const headersList = await headers();
            const testNow = headersList.get('x-test-now-ms');
            if (testNow) {
                const parsed = parseInt(testNow, 10);
                if (!isNaN(parsed)) {
                    return parsed;
                }
            }
        } catch (e) {
            // Fallback for safety
            console.warn("Error reading headers:", e);
        }
    }
    return Date.now();
}
