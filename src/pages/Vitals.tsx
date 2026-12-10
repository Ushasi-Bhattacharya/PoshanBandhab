
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Activity, Bluetooth, Cable, HeartPulse, Plus, Trash2,
  Wifi, Info, Save, Unplug
} from 'lucide-react';
import { toast } from 'sonner';
import {
  CartesianGrid, Line, LineChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis
} from 'recharts';

import {
  loadVitalReadings,
  saveVitalReading,
  deleteVitalReading,
  type VitalReading,
  type VitalType,
  type VitalSource
} from '@/lib/vitalsService';

type Reading = VitalReading;

type LiveValues = {
  hr: number | null;
  spo2: number | null;
  temp: number | null;
};

const STORAGE_KEY = 'poshan_vitals_v1';

const DEFINITIONS: Record<
  VitalType,
  {
    name: string;
    unit: string;
    dual?: boolean;
    min: number;
    max: number;
    min2?: number;
    max2?: number;
  }
> = {
  hr: { name: 'Heart rate', unit: 'bpm', min: 20, max: 250 },
  bp: {
    name: 'Blood pressure',
    unit: 'mmHg',
    dual: true,
    min: 40,
    max: 300,
    min2: 20,
    max2: 200
  },
  glu: { name: 'Blood glucose', unit: 'mg/dL', min: 10, max: 1000 },
  wt: { name: 'Weight', unit: 'kg', min: 1, max: 500 },
  spo2: { name: 'Oxygen saturation (SpO₂)', unit: '%', min: 50, max: 100 },
  temp: { name: 'Temperature', unit: '°C', min: 25, max: 50 }
};

const TYPES = Object.keys(DEFINITIONS) as VitalType[];

const emptyLive: LiveValues = {
  hr: null,
  spo2: null,
  temp: null
};

function readStored(): Reading[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter(
        (r: any) =>
          r &&
          TYPES.includes(r.type) &&
          Number.isFinite(r.v1) &&
          Number.isFinite(r.t)
      )
      .map((r: any) => ({
        id: String(r.id ?? crypto.randomUUID()),
        type: r.type,
        v1: Number(r.v1),
        v2: Number.isFinite(r.v2) ? Number(r.v2) : null,
        t: Number(r.t),
        source: (
          ['manual', 'heart-rate-strap', 'poshan-device', 'usb'].includes(r.source)
            ? r.source
            : 'manual'
        ) as VitalSource
      }));
  } catch {
    return [];
  }
}

const formatDate = (timestamp: number) =>
  new Date(timestamp).toLocaleString([], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

const latestFor = (items: Reading[], type: VitalType) =>
  items.filter(r => r.type === type).sort((a, b) => b.t - a.t)[0];

const fmt = (r: Reading) =>
  DEFINITIONS[r.type].dual ? `${r.v1}/${r.v2 ?? '—'}` : String(r.v1);

export default function Vitals() {
  const [readings, setReadings] = useState<Reading[]>(() => {
    if (typeof window === 'undefined') return [];
    return readStored();
  });

  const [selected, setSelected] = useState<VitalType>('hr');
  const [type, setType] = useState<VitalType>('hr');
  const [value1, setValue1] = useState('');
  const [value2, setValue2] = useState('');

  const [when, setWhen] = useState(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  });

  const [live, setLive] = useState<LiveValues>(emptyLive);
  const [status, setStatus] = useState(
    'Loading your cloud records. You can also enter readings manually.'
  );

  const [connected, setConnected] = useState<
    'none' | 'strap' | 'poshan' | 'usb'
  >('none');

  const [cloudReady, setCloudReady] = useState(false);
  const [cloudAvailable, setCloudAvailable] = useState(false);

  const cloudIds = useRef(new Set<string>());
  const bluetoothDevice = useRef<any>(null);
  const usbPort = useRef<any>(null);
  const usbReader = useRef<any>(null);
  const usbActive = useRef(false);

  // Load cloud records and merge them with existing local records.
  useEffect(() => {
    let active = true;

    async function loadCloud() {
      try {
        const cloud = await loadVitalReadings();

        if (!active) return;

        cloud.forEach(r => cloudIds.current.add(r.id));

        setReadings(previous => {
          const combined = new Map<string, Reading>();

          cloud.forEach(r => combined.set(r.id, r));
          previous.forEach(r => {
            if (!combined.has(r.id)) combined.set(r.id, r);
          });

          return [...combined.values()].sort((a, b) => b.t - a.t);
        });

        setCloudAvailable(true);
        setStatus('Cloud records loaded. New readings can be saved to your account.');
      } catch (error) {
        if (!active) return;

        setCloudAvailable(false);
        setStatus(
          'Cloud records are currently unavailable. Local recording remains available.'
        );

        console.error('Vitals cloud loading failed:', error);
      } finally {
        if (active) setCloudReady(true);
      }
    }

    void loadCloud();

    return () => {
      active = false;
    };
  }, []);

  // Keep a local copy as a fallback.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(readings));
    } catch {
      toast.error('Could not save readings in this browser.');
    }
  }, [readings]);

  // Disconnect hardware when leaving the page.
  useEffect(() => {
    return () => {
      try {
        if (bluetoothDevice.current?.gatt?.connected) {
          bluetoothDevice.current.gatt.disconnect();
        }
      } catch {}

      usbActive.current = false;

      try {
        usbReader.current?.cancel();
      } catch {}

      try {
        usbPort.current?.close();
      } catch {}
    };
  }, []);

  const latest = useMemo(
    () =>
      Object.fromEntries(
        TYPES.map(k => [k, latestFor(readings, k)])
      ) as Record<VitalType, Reading | undefined>,
    [readings]
  );

  const selectedDefinition = DEFINITIONS[selected];

  const chartData = useMemo(
    () =>
      readings
        .filter(r => r.type === selected)
        .sort((a, b) => a.t - b.t)
        .slice(-30)
        .map(r => ({
          time: r.t,
          label: new Date(r.t).toLocaleDateString([], {
            day: 'numeric',
            month: 'short'
          }),
          first: r.v1,
          second: r.v2
        })),
    [readings, selected]
  );

  const history = useMemo(
    () => [...readings].sort((a, b) => b.t - a.t).slice(0, 50),
    [readings]
  );

  async function addReading(
    k: VitalType,
    first: number,
    second: number | null,
    timestamp = Date.now(),
    source: VitalSource = 'manual'
  ) {
    const reading: Reading = {
      id: crypto.randomUUID(),
      type: k,
      v1: first,
      v2: second,
      t: timestamp,
      source
    };

    // Save locally immediately.
    setReadings(previous => [reading, ...previous]);

    // Then attempt cloud storage.
    try {
      const saved = await saveVitalReading(reading);

      cloudIds.current.add(saved.id);
      setCloudAvailable(true);

      setReadings(previous =>
        previous.map(r => r.id === reading.id ? saved : r)
      );

      toast.success('Reading saved to your POSHAN BANDHAB account.');
    } catch (error) {
      console.error('Vitals cloud saving failed:', error);

      setCloudAvailable(false);
      toast.warning(
        'Reading saved locally. Cloud synchronisation is unavailable.'
      );
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();

    const def = DEFINITIONS[type];
    const first = Number(value1);
    const second = value2 === '' ? null : Number(value2);
    const timestamp = new Date(when).getTime();

    if (
      !Number.isFinite(first) ||
      first < def.min ||
      first > def.max
    ) {
      toast.error(
        `Enter a ${def.name.toLowerCase()} value between ${def.min} and ${def.max} ${def.unit}.`
      );
      return;
    }

    if (
      def.dual &&
      (
        second === null ||
        second < (def.min2 ?? 0) ||
        second > (def.max2 ?? 300)
      )
    ) {
      toast.error('Enter a valid lower blood-pressure value.');
      return;
    }

    if (!Number.isFinite(timestamp)) {
      toast.error('Choose a valid date and time.');
      return;
    }

    setSelected(type);
    setValue1('');
    setValue2('');

    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    setWhen(d.toISOString().slice(0, 16));

    await addReading(type, first, second, timestamp, 'manual');
  }

  async function connectHeartRate() {
    if (!(navigator as any).bluetooth) {
      setStatus(
        'Bluetooth is unavailable in this browser. Try a supported Chromium browser over HTTPS.'
      );
      return;
    }

    try {
      setStatus('Choose your heart-rate strap in the Bluetooth pairing window.');

      const device = await (navigator as any).bluetooth.requestDevice({
        filters: [{ services: ['heart_rate'] }]
      });

      bluetoothDevice.current = device;

      device.addEventListener('gattserverdisconnected', () => {
        setConnected('none');
        setLive(emptyLive);
        setStatus('Heart-rate strap disconnected.');
      });

      const server = await device.gatt.connect();
      const service = await server.getPrimaryService('heart_rate');
      const characteristic = await service.getCharacteristic(
        'heart_rate_measurement'
      );

      characteristic.addEventListener(
        'characteristicvaluechanged',
        (event: any) => {
          const data = event.target.value;
          const flags = data.getUint8(0);
          const bpm = (flags & 1)
            ? data.getUint16(1, true)
            : data.getUint8(1);

          setLive(previous => ({ ...previous, hr: bpm }));
        }
      );

      await characteristic.startNotifications();

      setConnected('strap');
      setStatus(`Connected to ${device.name || 'heart-rate strap'}.`);
    } catch (error: any) {
      setStatus(
        error?.name === 'NotFoundError'
          ? 'No device was selected.'
          : `Bluetooth connection failed: ${error?.message || 'unknown error'}`
      );
    }
  }

  function parseDeviceLine(
    line: string,
    source: 'poshan-device' | 'usb'
  ) {
    const parts = line.trim().split(',');

    if (parts.length < 3) return;

    const h = Number.parseFloat(parts[0]);
    const s = Number.parseFloat(parts[1]);
    const t = Number.parseFloat(parts[2]);

    const next = {
      hr: h >= 20 && h <= 250 ? Math.round(h) : null,
      spo2: s >= 50 && s <= 100 ? Math.round(s) : null,
      temp: t >= 25 && t <= 50 ? Math.round(t * 10) / 10 : null
    };

    setLive(next);

    setStatus(
      source === 'usb'
        ? 'USB device connected. Live values are displayed below.'
        : 'Poshan device connected. Live values are displayed below.'
    );
  }

  async function connectPoshanBluetooth() {
    const api = navigator as any;

    if (!api.bluetooth) {
      setStatus(
        'Bluetooth is unavailable in this browser. Use a supported Chromium browser over HTTPS.'
      );
      return;
    }

    try {
      const serviceId =
        '6e400001-b5a3-f393-e0a9-e50e24dcca9e';

      const characteristicId =
        '6e400003-b5a3-f393-e0a9-e50e24dcca9e';

      setStatus('Choose PoshanVitals in the Bluetooth pairing window.');

      const device = await api.bluetooth.requestDevice({
        filters: [{ namePrefix: 'PoshanVitals' }],
        optionalServices: [serviceId]
      });

      bluetoothDevice.current = device;

      device.addEventListener('gattserverdisconnected', () => {
        setConnected('none');
        setLive(emptyLive);
        setStatus('Poshan device disconnected.');
      });

      const server = await device.gatt.connect();
      const service = await server.getPrimaryService(serviceId);

      const characteristic = await service.getCharacteristic(
        characteristicId
      );

      const decoder = new TextDecoder();

      characteristic.addEventListener(
        'characteristicvaluechanged',
        (event: any) => {
          parseDeviceLine(
            decoder.decode(event.target.value),
            'poshan-device'
          );
        }
      );

      await characteristic.startNotifications();

      setConnected('poshan');

      setStatus(
        'Poshan device connected. Keep the sensor positioned as described by its manufacturer.'
      );
    } catch (error: any) {
      setStatus(
        error?.name === 'NotFoundError'
          ? 'No device was selected.'
          : `Device connection failed: ${error?.message || 'unknown error'}`
      );
    }
  }

  async function connectUsb() {
    const api = navigator as any;

    if (!api.serial) {
      setStatus(
        'USB serial is unavailable in this browser. Try a supported Chromium browser on a computer.'
      );
      return;
    }

    try {
      const port = await api.serial.requestPort();

      usbPort.current = port;
      setLive(emptyLive);

      await port.open({ baudRate: 115200 });

      usbActive.current = true;
      setConnected('usb');
      setStatus('USB device connected.');

      const decoder = new TextDecoderStream();

      port.readable.pipeTo(decoder.writable).catch(() => {});

      const reader = decoder.readable.getReader();

      usbReader.current = reader;

      let buffer = '';

      while (usbActive.current) {
        const result = await reader.read();

        if (result.done) break;

        buffer += result.value;

        let newline = buffer.indexOf('\n');

        while (newline >= 0) {
          parseDeviceLine(buffer.slice(0, newline), 'usb');

          buffer = buffer.slice(newline + 1);
          newline = buffer.indexOf('\n');
        }
      }
    } catch (error: any) {
      setStatus(
        `USB connection failed: ${error?.message || 'unknown error'}`
      );
    } finally {
      usbActive.current = false;

      try {
        usbReader.current?.releaseLock();
      } catch {}

      try {
        await usbPort.current?.close();
      } catch {}

      usbReader.current = null;
      usbPort.current = null;

      setConnected('none');
      setLive(emptyLive);
    }
  }

  async function disconnect() {
    if (connected === 'usb') {
      usbActive.current = false;

      try {
        await usbReader.current?.cancel();
      } catch {}

      return;
    }

    try {
      if (bluetoothDevice.current?.gatt?.connected) {
        bluetoothDevice.current.gatt.disconnect();
      }
    } catch {}

    setConnected('none');
    setLive(emptyLive);
    setStatus('Device disconnected.');
  }

  async function saveLive() {
    const now = Date.now();

    const source: VitalSource =
      connected === 'strap'
        ? 'heart-rate-strap'
        : connected === 'usb'
          ? 'usb'
          : 'poshan-device';

    const values: Array<{
      type: VitalType;
      value: number | null;
      source: VitalSource;
    }> = [
      { type: 'hr', value: live.hr, source },
      { type: 'spo2', value: live.spo2, source },
      { type: 'temp', value: live.temp, source }
    ];

    const available = values.filter(
      item => item.value !== null
    );

    if (!available.length) {
      toast.error('There are no live values to save yet.');
      return;
    }

    for (const item of available) {
      await addReading(
        item.type,
        item.value!,
        null,
        now,
        item.source
      );
    }
  }

  async function removeReading(reading: Reading) {
    setReadings(previous =>
      previous.filter(item => item.id !== reading.id)
    );

    if (!cloudIds.current.has(reading.id)) {
      toast.success('Local reading deleted.');
      return;
    }

    try {
      await deleteVitalReading(reading.id);
      cloudIds.current.delete(reading.id);
      toast.success('Reading deleted from your account.');
    } catch (error) {
      console.error('Vitals deletion failed:', error);

      // Restore the reading if cloud deletion failed.
      setReadings(previous => [...previous, reading]);

      toast.error('Could not delete the cloud reading. Please retry.');
    }
  }

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow mb-2">Your health records</p>
          <h1 className="text-2xl font-bold tracking-tight md:text-[28px]">
            My Vitals
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Record measurements, review your history and observe changes over time.
          </p>
        </div>

        <span className="chip">
          <Activity size={14} />
          Personal tracking
        </span>
      </div>

      <div className="rounded-2xl border border-amber-300/60 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
        <div className="flex items-center gap-2 font-semibold">
          <Info size={17} />
          Important information
        </div>

        <p className="mt-1 leading-relaxed">
          This tool stores measurements for personal reference. It does not
          diagnose conditions, determine whether a reading is safe, or provide
          treatment or dietary advice. Consumer sensors can be inaccurate;
          use an appropriate validated device and discuss concerns with a
          qualified healthcare professional. If you feel seriously unwell,
          tell a trusted adult and seek medical help promptly.
        </p>
      </div>

      <section className="panel p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="section-title">Live readings</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Connect a compatible sensor to display measurements.
            </p>
          </div>

          <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
              connected === 'none'
                ? 'bg-muted text-muted-foreground'
                : 'bg-secondary text-primary'
            }`}
          >
            {connected === 'none' ? 'Not connected' : 'Connected'}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { label: 'Heart rate', value: live.hr, unit: 'bpm' },
            { label: 'SpO₂', value: live.spo2, unit: '%' },
            { label: 'Skin temperature', value: live.temp, unit: '°C' }
          ].map(item => (
            <div
              key={item.label}
              className="rounded-xl border bg-background p-4"
            >
              <p className="text-xs text-muted-foreground">
                {item.label}
              </p>

              <p className="mt-2 font-display text-3xl font-bold tabular-nums">
                {item.value ?? '—'}
                <span className="text-sm font-normal text-muted-foreground">
                  {' '}{item.unit}
                </span>
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            className="btn-primary"
            type="button"
            onClick={connectHeartRate}
            disabled={connected !== 'none'}
          >
            <Bluetooth size={16} />
            Heart-rate strap
          </button>

          <button
            className="btn-secondary"
            type="button"
            onClick={connectPoshanBluetooth}
            disabled={connected !== 'none'}
          >
            <Wifi size={16} />
            Poshan Bluetooth
          </button>

          <button
            className="btn-secondary"
            type="button"
            onClick={connectUsb}
            disabled={connected !== 'none'}
          >
            <Cable size={16} />
            USB device
          </button>

          {connected !== 'none' && (
            <button
              className="btn-secondary"
            >= 0) { parseDeviceLine(buffer.slice(0, newline), 'usb'); buffer = buffer.slice(newline + 1); newline = buffer.indexOf('\n'); }
      }
    } catch (error: any) { setStatus(`USB connection failed: ${error?.message || 'unknown error'}`); }
    finally { usbActive.current = false; try { usbReader.current?.releaseLock(); } catch {} try { await usbPort.current?.close(); } catch {} usbReader.current = null; usbPort.current = null; setConnected('none'); setLive(emptyLive); }
  }
  async function disconnect() {
    if (connected === 'usb') { usbActive.current = false; try { await usbReader.current?.cancel(); } catch {} return; }
    try { if (bluetoothDevice.current?.gatt?.connected) bluetoothDevice.current.gatt.disconnect(); } catch {}
    setConnected('none'); setLive(emptyLive); setStatus('Device disconnected.');
  }
  function saveLive() {
    let count = 0, now = Date.now();
    if (live.hr !== null) { addReading('hr', live.hr, null, now, connected === 'strap' ? 'heart-rate-strap' : connected === 'usb' ? 'usb' : 'poshan-device'); count++; }
    if (live.spo2 !== null) { addReading('spo2', live.spo2, null, now, connected === 'usb' ? 'usb' : 'poshan-device'); count++; }
    if (live.temp !== null) { addReading('temp', live.temp, null, now, connected === 'usb' ? 'usb' : 'poshan-device'); count++; }
    if (!count) { toast.error('There are no live values to save yet.'); return; }
    toast.success(`${count} live reading${count === 1 ? '' : 's'} saved.`);
  }

  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><p className="eyebrow mb-2">Your health records</p><h1 className="text-2xl font-bold tracking-tight md:text-[28px]">My Vitals</h1><p className="mt-2 max-w-2xl text-sm text-muted-foreground">Record measurements, review your history and observe changes over time.</p></div>
      <span className="chip"><Activity size={14}/> Personal tracking</span>
    </div>
    <div className="rounded-2xl border border-amber-300/60 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
      <div className="flex items-center gap-2 font-semibold"><Info size={17}/> Important information</div>
      <p className="mt-1 leading-relaxed">This tool stores measurements for personal reference. It does not diagnose conditions, determine whether a reading is safe, or provide treatment or dietary advice. Consumer sensors can be inaccurate; use an appropriate validated device and discuss concerns with a qualified healthcare professional. If you feel seriously unwell, tell a trusted adult and seek medical help promptly.</p>
    </div>

    <section className="panel p-5">
      <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="section-title">Live readings</h2><p className="mt-1 text-xs text-muted-foreground">Connect a compatible sensor to display measurements.</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${connected === 'none' ? 'bg-muted text-muted-foreground' : 'bg-secondary text-primary'}`}>{connected === 'none' ? 'Not connected' : 'Connected'}</span></div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[{ label: 'Heart rate', value: live.hr, unit: 'bpm' }, { label: 'SpO₂', value: live.spo2, unit: '%' }, { label: 'Skin temperature', value: live.temp, unit: '°C' }].map(item => <div key={item.label} className="rounded-xl border bg-background p-4"><p className="text-xs text-muted-foreground">{item.label}</p><p className="mt-2 font-display text-3xl font-bold tabular-nums">{item.value ?? '—'} <span className="text-sm font-normal text-muted-foreground">{item.unit}</span></p></div>)}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button className="btn-primary" type="button" onClick={connectHeartRate} disabled={connected !== 'none'}><Bluetooth size={16}/> Heart-rate strap</button>
        <button className="btn-secondary" type="button" onClick={connectPoshanBluetooth} disabled={connected !== 'none'}><Wifi size={16}/> Poshan Bluetooth</button>
        <button className="btn-secondary" type="button" onClick={connectUsb} disabled={connected !== 'none'}><Cable size={16}/> USB device</button>
        {connected !== 'none' && <button className="btn-secondary" type="button" onClick={disconnect}><Unplug size={16}/> Disconnect</button>}
        <button className="btn-secondary" type="button" onClick={saveLive}><Save size={16}/> Save live values</button>
      </div>
      <p className="mt-3 text-xs text-muted-foreground" role="status">{status}</p>
      <p className="mt-2 text-xs text-muted-foreground">Browser support varies. Bluetooth and USB access generally require a compatible Chromium browser, a secure HTTPS page and a user-initiated connection.</p>
    </section>

    <section>
      <div className="mb-3 flex items-center gap-2"><HeartPulse size={19} className="text-primary"/><h2 className="section-title">Latest recorded measurements</h2></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {TYPES.map(k => { const def = DEFINITIONS[k], r = latest[k]; return <button key={k} type="button" onClick={() => setSelected(k)} aria-pressed={selected === k} className={`panel p-4 text-left transition-colors hover:bg-secondary/40 ${selected === k ? 'border-primary ring-1 ring-primary' : ''}`}><p className="text-xs text-muted-foreground">{def.name}</p><p className="mt-2 font-display text-2xl font-bold tabular-nums">{r ? fmt(r) : '—'} <span className="text-sm font-normal text-muted-foreground">{def.unit}</span></p><p className="mt-1 text-xs text-muted-foreground">{r ? formatDate(r.t) : 'No readings recorded'}</p></button>; })}
      </div>
    </section>

    <section className="panel p-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="section-title">{selectedDefinition.name} trend</h2><p className="mt-1 text-xs text-muted-foreground">Most recent {chartData.length} records. A chart shows recorded values, not a clinical interpretation.</p></div><select className="field w-auto min-w-44" value={selected} onChange={e => setSelected(e.target.value as VitalType)} aria-label="Choose measurement trend">{TYPES.map(k => <option key={k} value={k}>{DEFINITIONS[k].name}</option>)}</select></div>
      <div className="mt-5 h-64 w-full">
        {chartData.length < 2 ? <div className="flex h-full items-center justify-center rounded-xl bg-muted/40 px-4 text-center text-sm text-muted-foreground">{chartData.length === 0 ? `No ${selectedDefinition.name.toLowerCase()} readings yet.` : 'Add another reading to see a trend.'}</div> : <ResponsiveContainer width="100%" height="100%"><LineChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}><CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))"/><XAxis dataKey="label" tick={{ fontSize: 11 }} minTickGap={20}/><YAxis tick={{ fontSize: 11 }} width={48} domain={['auto', 'auto']}/><Tooltip labelFormatter={(_, payload) => payload?.[0]?.payload?.time ? formatDate(payload[0].payload.time) : ''}/><Line type="monotone" dataKey="first" name={selectedDefinition.dual ? 'Systolic' : selectedDefinition.name} stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 3 }}/>{selectedDefinition.dual && <Line type="monotone" dataKey="second" name="Diastolic" stroke="#b77932" strokeWidth={2.5} dot={{ r: 3 }}/>}</LineChart></ResponsiveContainer>}
      </div>
    </section>

    <section className="panel p-5">
      <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="section-title">Add a reading</h2><p className="mt-1 text-xs text-muted-foreground">Manual entries are labelled separately from sensor readings.</p></div><Plus size={19} className="text-primary"/></div>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <label className="text-xs font-medium text-muted-foreground">Measurement<select className="field mt-1" value={type} onChange={e => setType(e.target.value as VitalType)}>{TYPES.map(k => <option key={k} value={k}>{DEFINITIONS[k].name}</option>)}</select></label>
        <label className="text-xs font-medium text-muted-foreground">{DEFINITIONS[type].dual ? 'Systolic (upper)' : `Value (${DEFINITIONS[type].unit})`}<input className="field mt-1" type="number" step="any" value={value1} onChange={e => setValue1(e.target.value)} required/></label>
        {DEFINITIONS[type].dual && <label className="text-xs font-medium text-muted-foreground">Diastolic (lower)<input className="field mt-1" type="number" step="any" value={value2} onChange={e => setValue2(e.target.value)} required/></label>}
        <label className="text-xs font-medium text-muted-foreground">Date and time<input className="field mt-1" type="datetime-local" value={when} onChange={e => setWhen(e.target.value)} required/></label>
        <div className="flex items-end"><button className="btn-primary w-full" type="submit">Save reading</button></div>
      </form>
    </section>

    <section className="panel p-5">
      <div className="mb-3 flex items-center justify-between"><div><h2 className="section-title">Reading history</h2><p className="mt-1 text-xs text-muted-foreground">Showing up to 50 most recent records.</p></div><span className="chip">{readings.length} total</span></div>
      {history.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">Nothing recorded yet. Add your first reading above.</p> : <ul className="divide-y divide-border">{history.map(r => <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="text-sm font-semibold">{DEFINITIONS[r.type].name}: {fmt(r)} {DEFINITIONS[r.type].unit}</p><p className="mt-1 text-xs text-muted-foreground">{formatDate(r.t)} · {r.source === 'manual' ? 'Manual entry' : r.source === 'heart-rate-strap' ? 'Heart-rate strap' : r.source === 'usb' ? 'USB sensor' : 'Poshan device'}</p></div><button className="btn-secondary min-h-9 px-3 py-1.5 text-xs" type="button" onClick={() => setReadings(prev => prev.filter(x => x.id !== r.id))} aria-label={`Delete ${DEFINITIONS[r.type].name} reading`}><Trash2 size={14}/> Delete</button></li>)}</ul>}
      <p className="mt-3 text-xs text-muted-foreground">Records are stored locally in this browser on this device. They are not automatically uploaded to your POSHAN BANDHAB cloud account or shared with NutriBuddy.</p>
    </section>
  </div>;
}
