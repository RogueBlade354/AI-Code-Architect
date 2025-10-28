// FIX: Imported the `React` namespace to make `React.Dispatch` and `React.SetStateAction` types available.
import React, { useState, useEffect } from 'react';

/**
 * A custom hook to manage state in local storage.
 * @param key The key to use in local storage.
 * @param initialValue The initial value to use if no value is found in local storage.
 * @returns A stateful value, and a function to update it.
 */
function useLocalStorage<T>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
    // State to store our value
    // Pass initial state function to useState so logic is only executed once
    const [storedValue, setStoredValue] = useState<T>(() => {
        if (typeof window === 'undefined') {
            return initialValue;
        }
        try {
            // Get from local storage by key
            const item = window.localStorage.getItem(key);
            // Parse stored json or if none return initialValue
            return item ? JSON.parse(item) : initialValue;
        } catch (error) {
            // If error also return initialValue
            console.error(`Error reading localStorage key “${key}”:`, error);
            return initialValue;
        }
    });

    // useEffect to update local storage when the state changes
    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }
        try {
            // Allow value to be a function so we have same API as useState
            const valueToStore = JSON.stringify(storedValue);
            // Save state
            window.localStorage.setItem(key, valueToStore);
        } catch (error) {
            // A more advanced implementation would handle the error case
            console.error(`Error setting localStorage key “${key}”:`, error);
        }
    }, [key, storedValue]);

    return [storedValue, setStoredValue];
}

export default useLocalStorage;