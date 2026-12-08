import { fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';

import TestAppWrapper from '@/tests/TestAppWrapper';

import PlannerScreen from './PlannerScreen';

describe('Planner screen', () => {
  it('lets users choose a suggestion and edit it in the composer', () => {
    render(<PlannerScreen />, { wrapper: TestAppWrapper });

    const composer = screen.getByLabelText('Tulis rencanamu untuk SARA...');
    fireEvent.changeText(composer, 'Belajar besok\nBaca catatan');
    expect(composer).toHaveDisplayValue('Belajar besok\nBaca catatan');

    const example = 'Belajar algoritma besok jam 10.00';
    fireEvent.press(screen.getByRole('button', { name: example }));
    expect(composer).toHaveDisplayValue(example);

    fireEvent.changeText(composer, 'Review materi APPL besok jam 10 pagi');
    expect(composer).toHaveDisplayValue('Review materi APPL besok jam 10 pagi');
  });

  it('prepares an unavailable send action without faking a response', () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    render(<PlannerScreen />, { wrapper: TestAppWrapper });

    const composer = screen.getByLabelText('Tulis rencanamu untuk SARA...');
    fireEvent.changeText(composer, 'Rapat besok jam 9');
    fireEvent.press(screen.getByRole('button', { name: 'Send plan' }));

    expect(alert).toHaveBeenCalledWith('Belum tersedia.');
  });

  it('hides the suggestions block when no suggestions exist', () => {
    render(<PlannerScreen suggestions={[]} />, {
      wrapper: TestAppWrapper,
    });

    expect(screen.queryByText('COBA MULAI DENGAN')).toBeNull();
  });
});
