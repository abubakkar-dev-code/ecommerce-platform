const starRow = "block w-[82px] max-w-none sm:w-[104px]";

export default function Rating({ value }: { value: number }) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:gap-x-[13px] sm:text-sm">
      <span className="relative inline-flex" aria-hidden="true">
        <img src="/homepage/stars.svg" alt="" className={`${starRow} opacity-30 grayscale`} />
        <span style={{ width: `${value * 20}%` }} className="absolute inset-y-0 left-0 overflow-hidden">
          <img src="/homepage/stars.svg" alt="" className={starRow} />
        </span>
      </span>
      <span aria-label={`Rating ${value} out of 5`} role="img" className="font-semibold text-muted">{value}/5</span>
    </span>
  );
}
