import { useEffect } from 'react';

const INTERACTIVE_SELECTOR = [
  'button:not(:disabled)',
  'a[href]',
  '[role="button"]:not([aria-disabled="true"])',
  '[role="menuitem"]:not([aria-disabled="true"])',
  '[role="menuitemcheckbox"]:not([aria-disabled="true"])',
  '[role="menuitemradio"]:not([aria-disabled="true"])',
  '[role="tab"]:not([aria-disabled="true"])',
  '[role="checkbox"]:not([aria-disabled="true"])',
  '[role="switch"]:not([aria-disabled="true"])',
  '[role="option"]:not([aria-disabled="true"])',
  '[role="radio"]:not([aria-disabled="true"])',
  'summary',
  'select:not(:disabled)',
  'input[type="button"]:not(:disabled)',
  'input[type="submit"]:not(:disabled)',
  'input[type="reset"]:not(:disabled)',
  'input[type="checkbox"]:not(:disabled)',
  'input[type="radio"]:not(:disabled)',
  'input[type="range"]:not(:disabled)'
].join(',');

export default function GlobalButtonSounds() {
  useEffect(() => {
    let audioContext = null;
    let lastHoverAt = 0;
    let lastHoveredElement = null;

    const getAudioContext = () => {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      if (!audioContext || audioContext.state === 'closed') audioContext = new AudioContextClass();
      if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
      return audioContext;
    };

    const playTone = (frequency, endFrequency, duration, volume, waveform = 'sine') => {
      try {
        const context = getAudioContext();
        if (!context || context.state !== 'running') return;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const now = context.currentTime;
        oscillator.type = waveform;
        oscillator.frequency.setValueAtTime(frequency, now);
        oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), now + duration);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(volume, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(now);
        oscillator.stop(now + duration + 0.01);
        oscillator.onended = () => {
          oscillator.disconnect();
          gain.disconnect();
        };
      } catch (_) {
        // O áudio nunca deve impedir a execução de uma funcionalidade.
      }
    };

    const findInteractive = target => {
      if (!(target instanceof Element)) return null;
      const control = target.closest(INTERACTIVE_SELECTOR);
      if (!control || control.getAttribute('aria-disabled') === 'true') return null;
      return control;
    };

    const handlePointerOver = event => {
      const control = findInteractive(event.target);
      if (!control || (event.relatedTarget instanceof Node && control.contains(event.relatedTarget))) return;
      if (control === lastHoveredElement && Date.now() - lastHoverAt < 180) return;
      const now = Date.now();
      if (now - lastHoverAt < 45) return;
      lastHoverAt = now;
      lastHoveredElement = control;
      playTone(760, 1020, 0.06, 0.026, 'sine');
    };

    const handlePointerOut = event => {
      const control = findInteractive(event.target);
      if (control && !(event.relatedTarget instanceof Node && control.contains(event.relatedTarget)) && control === lastHoveredElement) {
        lastHoveredElement = null;
      }
    };

    const handleClick = event => {
      if (!findInteractive(event.target)) return;
      // O clique desbloqueia o áudio nos navegadores que exigem gesto do usuário.
      const context = getAudioContext();
      if (!context) return;
      if (context.state === 'suspended') {
        context.resume().then(() => playTone(560, 280, 0.09, 0.05, 'triangle')).catch(() => {});
      } else {
        playTone(560, 280, 0.09, 0.05, 'triangle');
      }
    };

    document.addEventListener('pointerover', handlePointerOver, true);
    document.addEventListener('pointerout', handlePointerOut, true);
    document.addEventListener('click', handleClick, true);

    return () => {
      document.removeEventListener('pointerover', handlePointerOver, true);
      document.removeEventListener('pointerout', handlePointerOut, true);
      document.removeEventListener('click', handleClick, true);
      if (audioContext && audioContext.state !== 'closed') audioContext.close().catch(() => {});
    };
  }, []);

  return null;
}
