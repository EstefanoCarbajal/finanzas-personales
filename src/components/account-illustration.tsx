import bankStyle from './account-bank.module.css';
import s from './accounts.module.css';

function CashWallet() {
  return <svg viewBox="0 0 120 100" fill="none">
    <g transform="rotate(-8 56 54)" strokeLinejoin="round">
      <rect x="17" y="29" width="77" height="56" rx="11" fill="#165246" />
      <g transform="rotate(-13 54 35)">
        <rect x="28" y="15" width="55" height="38" rx="4" fill="#86cf85" stroke="#388660" strokeWidth="2" />
        <path d="M36 24h39v19H36z" stroke="#459765" strokeWidth="2" />
      </g>
      <g transform="rotate(17 66 35)">
        <rect x="36" y="13" width="56" height="39" rx="4" fill="#cef29f" stroke="#4c9d64" strokeWidth="2" />
        <path d="M42 26q6 0 6-7h32q0 7 6 7v14H42z" fill="#a2e081" stroke="#6abb70" strokeWidth="2" />
        <circle cx="64" cy="32" r="9" fill="#61b66f" />
        <path d="M64 28v8" stroke="#dcffa7" strokeWidth="3" strokeLinecap="round" />
      </g>
      <rect x="16" y="35" width="80" height="53" rx="11" fill="#125649" />
      <rect x="16" y="34" width="80" height="49" rx="10" fill="#2c9877" />
      <path d="M26 36h60a8 8 0 0 1 8 8v2H18v-2a8 8 0 0 1 8-8" fill="#58c296" />
      <path d="M24 51h61M25 77h56" stroke="#a0e3b9" strokeWidth="1.6" strokeDasharray="3 4" strokeLinecap="round" />
      <rect x="67" y="48" width="32" height="22" rx="8" fill="#135747" />
      <rect x="67" y="46" width="32" height="20" rx="8" fill="#20705e" />
      <circle cx="77" cy="56" r="4" fill="#ffdb70" />
    </g>
  </svg>;
}

export default function AccountIllustration({ cash }: { cash: boolean }) {
  return <span className={s.art} aria-hidden="true">
    {cash ? <CashWallet /> : <span className={s.plastic}>
      <span className={bankStyle.print} />
      <svg viewBox="0 0 88 58" fill="none">
        <rect x="10" y="13" width="18" height="14" rx="3" fill="#ffe6a7" />
        <path d="M16 13v14m6-14v14m-12-7h18" stroke="#cc9847" />
        <path d="M34 16q3 4 0 8m4-11q5 7 0 14" stroke="white" opacity=".8" strokeWidth="2" strokeLinecap="round" />
        <path d="M12 39h24m-24 7h35" stroke="white" opacity=".86" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </span>}
    <svg viewBox="0 0 120 100" fill="none">
      <g transform="rotate(12 90 75)">
        <circle cx="91" cy="76" r="18" fill="#cc7b20" />
        <circle cx="90" cy="73" r="18" fill="#ffcf4b" />
        <circle cx="90" cy="73" r="13" fill="#ffbb34" stroke="#ffe893" strokeWidth="2.5" />
        <path d="m90 64 6 9-6 9-6-9z" fill="#fff0ad" />
        <path d="M75 65q4-8 13-9" stroke="#fff9cb" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <path d="M102 10q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9ZM12 59q1 6 6 7-5 1-6 7-1-6-6-7 5-1 6-7Z" fill="#f4b731" />
      <circle cx="15" cy="23" r="3" fill="currentColor" opacity=".45" />
    </svg>
  </span>;
}
