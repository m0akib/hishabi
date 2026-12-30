import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { Data, defaultData, parseBackup } from './logic';

const KEY = 'hishabi_v1';

export function useStore() {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const current = useRef<Data | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const raw = await AsyncStorage.getItem(KEY);
      current.current = raw ? parseBackup(raw).data : defaultData();
      setData(current.current);
    } catch {
      // Stay on the error screen: starting empty here would overwrite existing records on the next save.
      setFailed(true);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const update = useCallback((fn: (d: Data) => Data) => {
    if (!current.current) return;
    const next = fn(current.current);
    current.current = next;
    setData(next);
    // One write at a time, so an older save can never land after a newer one.
    queue.current = queue.current
      .then(() => AsyncStorage.setItem(KEY, JSON.stringify(next)))
      .catch(() => Alert.alert('সেভ হয়নি', 'ফোনে জায়গা আছে কি না দেখুন, তারপর আবার চেষ্টা করুন।'));
  }, []);

  return { data, failed, load, update };
}
