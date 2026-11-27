// import { BASEURL, DEMOURL } from "../config/config";
// import { ApiResponse } from "../types/api.types";

// const DEMO_BASE_URL = `${DEMOURL}/WebServices/WS.php`;

// // Helper function for making API calls with fetch
// export const makeApiCall = async (endpoint: string, params: Record<string, string>): Promise<ApiResponse> => {
//     const queryString = new URLSearchParams(params).toString();
//     const url = `${DEMO_BASE_URL}?${queryString}`;

//     console.log('🌐 Making API call to:', url);

//     try {
//         const response = await fetch(url, {
//             method: 'GET',
//             headers: {
//                 'Accept': 'application/json',
//                 'Cache-Control': 'no-cache',
//                 'Pragma': 'no-cache'
//             },
//         });
//         if (!response.ok) {
//             throw new Error(`HTTP error! status: ${response.status}`);
//         }

//         const responseText = await response.text();

//         // Try to parse JSON
//         let parsedData: ApiResponse;
//         try {
//             parsedData = JSON.parse(responseText);
//         } catch (parseError) {
//             console.error('❌ JSON parse error:', parseError);
//             throw new Error('Invalid JSON response from server');
//         }

//         console.log('✅ Parsed response:', parsedData);
//         return parsedData;

//     } catch (error: any) {
//         console.error('🔥 API call error:', {
//             message: error.message,
//             stack: error.stack,
//         });
//         throw error;
//     }
// };

import { BASEURL, DEMOURL, LIVEURL } from "../config/config";
import { ApiResponse } from "../types/api.types";

const DEMO_BASE_URL = `${DEMOURL}/WebServices/WS.php`;
const LIVE_BASE_URL = `${LIVEURL}/WebServices/WS.php`;

export const makeApiCall = async (
    endpoint: string,
    params: Record<string, string>,
    retryCount: number = 0
): Promise<ApiResponse> => {
    const maxRetries = 2;
    const queryString = new URLSearchParams(params).toString();
    const url = `${LIVE_BASE_URL}?${queryString}`;
    
    console.log(`🌐 Making API call to: ${endpoint} ${url} (Attempt ${retryCount + 1})`);

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
                'Cache-Control': 'no-cache'
            },
            signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const responseText = await response.text();

        // Check for empty response
        if (!responseText || responseText.trim() === '') {
            throw new Error('Empty response from server');
        }

        // Log first 200 chars for debugging
        console.log('📝 Raw response (first 200 chars):', responseText.substring(0, 200));

        // Try to parse JSON
        let parsedData: ApiResponse;
        try {
            // Remove BOM and trim
            const cleanText = responseText.replace(/^\uFEFF/, '').trim();
            parsedData = JSON.parse(cleanText);
        } catch (parseError) {
            console.error('❌ JSON parse error. Raw response:', responseText);
            throw new Error('Invalid JSON response from server');
        }

        console.log(`✅ ${endpoint} response:`, parsedData.DATA?.[0]?.result);
        return parsedData;

    } catch (error: any) {
        console.error(`🔥 API error for ${endpoint}:`, error.message);

        // Retry logic for certain errors
        const shouldRetry =
            retryCount < maxRetries &&
            (error.message === 'Empty response from server' ||
             error.message === 'Invalid JSON response from server' ||
             error.name === 'AbortError');

        if (shouldRetry) {
            console.log(`🔄 Retrying ${endpoint}... (${retryCount + 1}/${maxRetries})`);
            await new Promise(resolve => setTimeout(resolve, 1000 * (retryCount + 1)));
            return makeApiCall(endpoint, params, retryCount + 1);
        }

        // Return a structured error response
        return {
            DATA: [{
                result: 'fail',
                msg: error.message || 'Unable to connect to server'
            }]
        } as ApiResponse;
    }
};