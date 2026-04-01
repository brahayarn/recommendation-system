import { render, screen } from '@testing-library/react';
import App from './App';

test('renders app without crashing', () => {
  render(<App />);
});

test('renders main app heading', () => {
  render(<App />);
  const heading = screen.getByText(/система рекомендації/i);
  expect(heading).toBeInTheDocument();
});

test('renders navigation tabs', () => {
  render(<App />);
  expect(screen.getByRole('button', { name: /дані/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /рекомендації/i })).toBeInTheDocument();
});
