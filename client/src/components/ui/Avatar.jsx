import { getInitials } from '../../utils/formatters';

const AVATAR_TONES = [
  'bg-indigo-100 text-indigo-700',
  'bg-sky-100 text-sky-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
  'bg-violet-100 text-violet-700'
];

function toneForName(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

export default function Avatar({ name = '', size = 'sm', className = '' }) {
  const sizes = {
    xs: 'h-6 w-6 text-[10px]',
    sm: 'h-7 w-7 text-[11px]',
    md: 'h-9 w-9 text-xs',
    lg: 'h-11 w-11 text-sm'
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${toneForName(name)} ${sizes[size] || sizes.sm} ${className}`}
      title={name}
    >
      {getInitials(name)}
    </span>
  );
}
