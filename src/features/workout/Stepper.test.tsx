import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Stepper } from './Stepper';

function setup(value: number | null, props: Partial<Parameters<typeof Stepper>[0]> = {}) {
  const onChange = vi.fn();
  render(<Stepper label="Kg" value={value} step={2.5} min={0} max={999} decimals onChange={onChange} {...props} />);
  return onChange;
}

describe('Stepper', () => {
  it('+ desde vacío empieza en el paso', async () => {
    const onChange = setup(null);
    await userEvent.click(screen.getByRole('button', { name: 'Más kg' }));
    expect(onChange).toHaveBeenCalledWith(2.5);
  });

  it('no pasa del máximo ni baja del mínimo', async () => {
    const onChange = setup(998, { max: 999 });
    await userEvent.click(screen.getByRole('button', { name: 'Más kg' }));
    expect(onChange).toHaveBeenLastCalledWith(999);
  });

  it('menos en el mínimo se queda en el mínimo', async () => {
    const onChange = setup(1);
    await userEvent.click(screen.getByRole('button', { name: 'Menos kg' }));
    expect(onChange).toHaveBeenCalledWith(0);
  });

  it('escribir «37,5» da 37.5', () => {
    const onChange = setup(null);
    const input = screen.getByRole('textbox', { name: 'Kg' });
    fireEvent.change(input, { target: { value: '37,5' } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenCalledWith(37.5);
  });

  it('escribir «abc» no cambia el valor y deja el anterior', () => {
    const onChange = setup(40);
    const input = screen.getByRole('textbox', { name: 'Kg' }) as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'abc' } });
    fireEvent.blur(input);
    expect(onChange).not.toHaveBeenCalled();
    expect(input.value).toBe('40');
  });

  it('borrar el campo deja el valor vacío', () => {
    const onChange = setup(40);
    const input = screen.getByRole('textbox', { name: 'Kg' });
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('las repeticiones son enteras', () => {
    const onChange = setup(null, { label: 'Reps', step: 1, decimals: false });
    const input = screen.getByRole('textbox', { name: 'Reps' }) as HTMLInputElement;
    fireEvent.change(input, { target: { value: '8,5' } });
    fireEvent.blur(input);
    expect(onChange).not.toHaveBeenCalled();
    expect(input).toHaveAttribute('inputmode', 'numeric');
  });
});
