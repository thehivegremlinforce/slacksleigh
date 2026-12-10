import type { Ref } from 'react';
import type { Direction } from '../game/engine';

interface VirtualDPadProps {
  onMove: (direction: Direction) => void;
  containerRef: Ref<HTMLDivElement>;
}

const BUTTONS: { direction: Direction; label: string; className: string; glyph: string }[] = [
  { direction: 'up', label: 'Up', className: 'dpad-up', glyph: '▲' },
  { direction: 'left', label: 'Left', className: 'dpad-left', glyph: '◀' },
  { direction: 'right', label: 'Right', className: 'dpad-right', glyph: '▶' },
  { direction: 'down', label: 'Down', className: 'dpad-down', glyph: '▼' },
];

const VirtualDPad = ({ onMove, containerRef }: VirtualDPadProps) => {
  return (
    <div ref={containerRef} className="virtual-dpad" role="group" aria-labelledby="gamepad-label">
      <div>
        <p id="gamepad-label">Gamepad</p>
        <p className="gamepad-hint">Tap an arrow or swipe the board.</p>
      </div>
      <div className="dpad-container">
        {BUTTONS.map((button) => (
          <button
            key={button.direction}
            type="button"
            className={`dpad-button ${button.className}`}
            aria-label={button.label}
            onPointerDown={(event) => {
              if (event.isPrimary !== false && !(event.button > 0)) onMove(button.direction);
            }}
            onClick={(event) => {
              if (event.detail === 0) onMove(button.direction);
            }}
          >
            {button.glyph}
          </button>
        ))}
      </div>
    </div>
  );
};

export default VirtualDPad;
