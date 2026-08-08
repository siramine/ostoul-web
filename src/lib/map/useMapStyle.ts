import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  listMapStyleOptions,
  readStoredMapStyleId,
  resolveMapStyleUrl,
  setStoredMapStyleId,
  subscribeMapStyle,
  type MapStyleId,
  type MapStyleOption,
} from './config';

export function useMapStyle(): {
  styleId: MapStyleId;
  styleUrl: string;
  options: MapStyleOption[];
  setStyleId: (id: MapStyleId) => void;
} {
  const [styleId, setStyleIdState] = useState<MapStyleId>(() => readStoredMapStyleId());
  const options = useMemo(() => listMapStyleOptions(), []);

  useEffect(() => subscribeMapStyle(setStyleIdState), []);

  const setStyleId = useCallback((id: MapStyleId) => {
    setStoredMapStyleId(id);
  }, []);

  return {
    styleId,
    styleUrl: resolveMapStyleUrl(styleId),
    options,
    setStyleId,
  };
}
