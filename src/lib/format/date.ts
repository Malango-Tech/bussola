type When = string | Date;

const formatter = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat("en-GB", options);
  return (when: When) => format.format(new Date(when));
};

/** "3 Sep" · "3 Sep 2026" · "14:05" · "3 Sep, 14:05" */
export const day = formatter({ day: "numeric", month: "short" });
export const fullDate = formatter({ day: "numeric", month: "short", year: "numeric" });
export const time = formatter({ hour: "2-digit", minute: "2-digit" });
export const dayTime = formatter({ day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
