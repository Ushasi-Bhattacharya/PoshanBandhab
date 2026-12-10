
import { supabase } from '@/lib/api';

export type VitalType = 'hr' | 'bp' | 'glu' | 'wt' | 'spo2' | 'temp';

export type VitalSource =
  | 'manual'
  | 'heart-rate-strap'
  | 'poshan-device'
  | 'usb';

export interface VitalReading {
  id: string;
  type: VitalType;
  v1: number;
  v2: number | null;
  t: number;
  source: VitalSource;
}

interface VitalRow {
  id: string;
  type: VitalType;
  v1: number;
  v2: number | null;
  recorded_at: string;
  source: VitalSource;
}

async function getUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    throw new Error('Please sign in to access your cloud vital records.');
  }

  return data.user.id;
}

function fromRow(row: VitalRow): VitalReading {
  return {
    id: row.id,
    type: row.type,
    v1: Number(row.v1),
    v2: row.v2 === null ? null : Number(row.v2),
    t: new Date(row.recorded_at).getTime(),
    source: row.source,
  };
}

export async function loadVitalReadings(): Promise<VitalReading[]> {
  const userId = await getUserId();

  const { data, error } = await supabase
    .from('vital_readings')
    .select('id,type,v1,v2,recorded_at,source')
    .eq('user_id', userId)
    .order('recorded_at', { ascending: false })
    .limit(500);

  if (error) {
    throw new Error(`Could not load cloud readings: ${error.message}`);
  }

  return (data ?? []).map(row => fromRow(row as VitalRow));
}

export async function saveVitalReading(
  reading: VitalReading
): Promise<VitalReading> {
  const userId = await getUserId();

  const { data, error } = await supabase
    .from('vital_readings')
    .insert({
      id: reading.id,
      user_id: userId,
      type: reading.type,
      v1: reading.v1,
      v2: reading.v2,
      recorded_at: new Date(reading.t).toISOString(),
      source: reading.source,
    })
    .select('id,type,v1,v2,recorded_at,source')
    .single();

  if (error) {
    throw new Error(`Could not save cloud reading: ${error.message}`);
  }

  return fromRow(data as VitalRow);
}

export async function deleteVitalReading(id: string): Promise<void> {
  const userId = await getUserId();

  const { error } = await supabase
    .from('vital_readings')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);

  if (error) {
    throw new Error(`Could not delete cloud reading: ${error.message}`);
  }
}
