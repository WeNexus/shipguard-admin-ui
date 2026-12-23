import { useEffect, useId, useState } from "react";
import {
  DatePicker,
  SButton,
  SDivider,
  SIcon,
  SPopover,
  Select,
  TextField,
} from "../ui";
const DateRangePicker = ({
  setActiveDates = () => {},
}: {
  setActiveDates?: Function;
}) => {
  const popoverId = `dates-${useId().replace(/:/g, "")}`;
  const today = new Date(new Date().setHours(0, 0, 0, 0));
  const yesterday = new Date(
    new Date(new Date().setDate(today.getDate() - 1)).setHours(0, 0, 0, 0),
  );
  const ranges = [
    {
      title: "Today",
      alias: "today",
      period: {
        since: today,
        until: today,
      },
    },
    {
      title: "Yesterday",
      alias: "yesterday",
      period: {
        since: yesterday,
        until: yesterday,
      },
    },
    {
      title: "Last 7 days",
      alias: "last7days",
      period: {
        since: new Date(
          new Date(new Date().setDate(today.getDate() - 7)).setHours(
            0,
            0,
            0,
            0,
          ),
        ),
        until: yesterday,
      },
    },
    {
      title: "Last 30 days",
      alias: "last30days",
      period: {
        since: new Date(
          new Date(new Date().setDate(today.getDate() - 30)).setHours(
            0,
            0,
            0,
            0,
          ),
        ),
        until: yesterday,
      },
    },
    {
      title: "Last 60 days",
      alias: "last60days",
      period: {
        since: new Date(
          new Date(new Date().setDate(today.getDate() - 60)).setHours(
            0,
            0,
            0,
            0,
          ),
        ),
        until: yesterday,
      },
    },
    {
      alias: "custom",
      title: "Custom",
      period: {
        since: today,
        until: today,
      },
    },
  ];

  const [activeDateRange, setActiveDateRange] = useState(ranges[0]);
  const [inputValues, setInputValues] = useState<{
    until?: string;
    since?: string;
  }>({});

  const [{ month, year }, setDate] = useState({
    month: activeDateRange.period.since.getMonth(),
    year: activeDateRange.period.since.getFullYear(),
  });
  const VALID_YYYY_MM_DD_DATE_REGEX = /^\d{4}-\d{1,2}-\d{1,2}/;
  function isDate(date: any) {
    return !isNaN(new Date(date).getDate());
  }
  function isValidYearMonthDayDateString(date: any) {
    return VALID_YYYY_MM_DD_DATE_REGEX.test(date) && isDate(date);
  }
  function isValidDate(date: any) {
    return date.length === 10 && isValidYearMonthDayDateString(date);
  }
  function parseYearMonthDayDateString(input: any) {
    const [year, month, day] = input.split("-");
    return new Date(Number(year), Number(month) - 1, Number(day));
  }
  function formatDateToYearMonthDayDateString(date: any) {
    const year = String(date.getFullYear());
    let month = String(date.getMonth() + 1);
    let day = String(date.getDate());
    if (month.length < 2) {
      month = String(month).padStart(2, "0");
    }
    if (day.length < 2) {
      day = String(day).padStart(2, "0");
    }
    return [year, month, day].join("-");
  }
  function formatDate(date: any) {
    return formatDateToYearMonthDayDateString(date);
  }
  function handleStartInputValueChange(value: any) {
    setInputValues((prevState) => {
      return { ...prevState, since: value };
    });
    if (isValidDate(value)) {
      const newSince = parseYearMonthDayDateString(value);
      setActiveDateRange((prevState) => {
        const newPeriod =
          prevState.period && newSince <= prevState.period.until
            ? { since: newSince, until: prevState.period.until }
            : { since: newSince, until: newSince };
        return {
          ...prevState,
          period: newPeriod,
        };
      });
    }
  }
  function handleEndInputValueChange(value: any) {
    setInputValues((prevState) => ({ ...prevState, until: value }));
    if (isValidDate(value)) {
      const newUntil = parseYearMonthDayDateString(value);
      setActiveDateRange((prevState) => {
        const newPeriod =
          prevState.period && newUntil >= prevState.period.since
            ? { since: prevState.period.since, until: newUntil }
            : { since: newUntil, until: newUntil };
        return {
          ...prevState,
          period: newPeriod,
        };
      });
    }
  }
  function handleViewChange(view: string) {
    const [year, month] = view.split("-");
    setDate({ month: Number(month) - 1, year: Number(year) });
  }
  function handleCalendarChange(value: string) {
    const [since, until] = value.split("--");
    // Only the first day is picked so far.
    if (!since || !until) return;
    // Parsed as local dates: `new Date("YYYY-MM-DD")` is UTC and can land on the day before.
    const start = parseYearMonthDayDateString(since);
    const end = parseYearMonthDayDateString(until);
    const newDateRange = ranges.find((range) => {
      return (
        range.period.since.valueOf() === start.valueOf() &&
        range.period.until.valueOf() === end.valueOf()
      );
    }) || {
      alias: "custom",
      title: "Custom",
      period: {
        since: start,
        until: end,
      },
    };
    setActiveDateRange(newDateRange);
  }
  useEffect(() => {
    if (activeDateRange) {
      setInputValues({
        since: formatDate(activeDateRange.period.since),
        until: formatDate(activeDateRange.period.until),
      });
      function monthDiff(referenceDate: any, newDate: any) {
        return (
          newDate.month -
          referenceDate.month +
          12 * (referenceDate.year - newDate.year)
        );
      }
      const monthDifference = monthDiff(
        { year, month },
        {
          year: activeDateRange.period.until.getFullYear(),
          month: activeDateRange.period.until.getMonth(),
        },
      );
      if (monthDifference > 1 || monthDifference < 0) {
        setDate({
          month: activeDateRange.period.until.getMonth(),
          year: activeDateRange.period.until.getFullYear(),
        });
      }
    }
  }, [activeDateRange]);
  const buttonValue =
    activeDateRange.title === "Custom"
      ? activeDateRange.period.since.toDateString() +
        " - " +
        activeDateRange.period.until.toDateString()
      : activeDateRange.title;
  return (
    <>
      <SButton icon="calendar" commandFor={popoverId}>
        {buttonValue}
      </SButton>
      <SPopover id={popoverId}>
        {/* s-popover grows to fit its content, and the calendar fills whatever it gets. */}
        <div className="flex w-80 max-w-[calc(100vw-2rem)] flex-col md:w-[720px] md:flex-row">
          <div className="p-4 pb-0 md:hidden">
            <Select
              label="Date range"
              labelHidden
              onValueChange={(value) =>
                setActiveDateRange(ranges.find(({ alias }) => alias === value))
              }
              value={activeDateRange.alias}
              options={ranges.map(({ alias, title }) => ({
                label: title,
                value: alias,
              }))}
            />
          </div>
          <div
            role="group"
            aria-label="Date range"
            className="hidden w-40 shrink-0 flex-col gap-0.5 border-r border-pui-border-subdued p-1 md:flex"
          >
            {ranges.map((range) => {
              const isSelected = range.alias === activeDateRange.alias;
              return (
                <button
                  key={range.alias}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setActiveDateRange(range)}
                  className="flex items-center justify-between rounded-pui-control px-2 py-1 text-left font-pui text-[13px] leading-5 tracking-[-0.13px] text-pui-text hover:bg-pui-hover focus-visible:outline-2 focus-visible:outline-pui-focus"
                >
                  {range.title}
                  {isSelected && <SIcon type="check" />}
                </button>
              );
            })}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-4 p-4">
            <div className="flex items-center gap-2">
              <TextField
                label="Since"
                labelHidden
                icon="calendar"
                value={inputValues.since ?? ""}
                onValueChange={handleStartInputValueChange}
                autoComplete="off"
              />
              <SIcon type="arrow-right" />
              <TextField
                label="Until"
                labelHidden
                icon="calendar"
                value={inputValues.until ?? ""}
                onValueChange={handleEndInputValueChange}
                autoComplete="off"
              />
            </div>
            <DatePicker
              type="range"
              view={`${year}-${String(month + 1).padStart(2, "0")}`}
              value={`${formatDate(activeDateRange.period.since)}--${formatDate(activeDateRange.period.until)}`}
              onViewChange={(event) =>
                handleViewChange(event.currentTarget.view)
              }
              onChange={(event) =>
                handleCalendarChange(event.currentTarget.value)
              }
            />
          </div>
        </div>
        <SDivider />
        <div className="flex justify-between p-4">
          <SButton commandFor={popoverId} command="--hide">
            Cancel
          </SButton>
          <SButton
            variant="primary"
            commandFor={popoverId}
            command="--hide"
            onClick={() => setActiveDates(activeDateRange)}
          >
            Apply
          </SButton>
        </div>
      </SPopover>
    </>
  );
};

export default DateRangePicker;
