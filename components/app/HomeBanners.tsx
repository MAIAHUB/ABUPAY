import Link from 'next/link'

const banners = [
  { href: '/app/remittance', img: '/banners/send.svg', title: 'Send money to Bangladesh', sub: 'Low fees, fast' },
  { href: '/app/activity', img: '/banners/salary.svg', title: 'Salary, the day it lands', sub: 'Get notified instantly' },
]

/** Two promo tiles in one row, aligned with the other home cards. */
export function HomeBanners() {
  return (
    <div className="grid grid-cols-2 gap-3">
      {banners.map((b) => (
        <Link
          key={b.href}
          href={b.href}
          className="rounded-2xl border border-accent-500/50 bg-white p-3 flex flex-col hover:shadow-md transition-all"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={b.img} alt="" className="w-full aspect-square rounded-xl bg-accent-50 p-2 object-contain" />
          <div className="mt-2 font-semibold text-sm text-primary-700 leading-snug">{b.title}</div>
          <div className="text-[11px] text-gray-500">{b.sub}</div>
        </Link>
      ))}
    </div>
  )
}
