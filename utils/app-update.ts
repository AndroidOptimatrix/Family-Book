import { Platform } from 'react-native';
import { getBuildNumber } from 'react-native-device-info';
import SpInAppUpdates, {
    IAUUpdateKind,
} from 'sp-react-native-in-app-updates';

const inAppUpdates = new SpInAppUpdates(true);

export const checkForAppUpdate = async (): Promise<void> => {
    try {
        console.log('[AppUpdate] Checking for updates...');

        const currentBuildNumber =
            Platform.OS === 'android' ? getBuildNumber() : undefined;
        const result = await inAppUpdates.checkNeedsUpdate(
            currentBuildNumber ? { curVersion: currentBuildNumber } : undefined,
        );

        console.log('[AppUpdate] Update check result:', result);

        if (result.shouldUpdate) {
            console.log('[AppUpdate] Update available:', result.storeVersion);

            await inAppUpdates.startUpdate({
                updateType: IAUUpdateKind.IMMEDIATE,
            });
        } else {
            console.log('[AppUpdate] No update available.');
        }
    } catch (error) {
        console.error('[AppUpdate] Update check failed:', error);
    }
};
