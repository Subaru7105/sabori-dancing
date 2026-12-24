import { useId, useState, type FormEvent } from 'react';
import { cleanName, NAME_MAX } from '../app/ranking';

interface Props {
  initial: string;
  action: string;
  busy: boolean;
  onSubmit: (name: string) => void;
}

export function NameForm({ initial, action, busy, onSubmit }: Props) {
  const [value, setValue] = useState(initial);
  // 結果画面とランキングで同時に表示されることがある
  const id = useId();
  const name = cleanName(value);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name && !busy) onSubmit(name);
  };
  return (
    <form className="name-form" onSubmit={submit}>
      <label htmlFor={id}>ニックネーム（{NAME_MAX}文字まで、全員に公開）</label>
      <input id={id} value={value} onChange={(e) => setValue(e.target.value)} autoComplete="nickname" enterKeyHint="done" />
      <button type="submit" disabled={!name || busy}>{busy ? '送信中……' : action}</button>
    </form>
  );
}
