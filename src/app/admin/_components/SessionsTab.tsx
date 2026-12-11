"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Column,
  Row,
  SegmentedControl,
  Tag,
  Text,
  type TableColumn,
} from "@once-ui-system/core";
import { formatDate, formatShortDate, formatTime } from "@/lib/utils";
import { AdminTable } from "./AdminTable";
import { CapacityCell, NameCell } from "./cells";
import { SessionsCalendar } from "./SessionsCalendar";
import { useAdminRegistrations, useAdminSessions } from "./queries";
import {
  byDate,
  byNumber,
  byText,
  downloadCsv,
  minutesOf,
  searchFields,
} from "./tableUtils";
import type { AdminSession } from "./types";

type TypeFilter = "all" | "daytime" | "evening";
type View = "table" | "calendar";

const meetingOf = (session: AdminSession) => ({
  link: session.meetingLink || session.teamsLink || "",
  type: session.meetingType || (session.teamsLink ? "teams" : "none"),
});

const matchSearch = searchFields<AdminSession>((s) => [
  s.programName,
  s.sessionDate,
  s.sessionTime,
]);

export function SessionsTab() {
  const router = useRouter();
  const sessions = useAdminSessions();
  const registrations = useAdminRegistrations();
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [view, setView] = useState<View>("table");

  const confirmedBySession = useMemo(() => {
    const counts = new Map<string, number>();
    for (const reg of registrations.data ?? []) {
      if (reg.status === "CONFIRMED")
        counts.set(reg.sessionId, (counts.get(reg.sessionId) ?? 0) + 1);
    }
    return counts;
  }, [registrations.data]);
  const countFor = (session: AdminSession) =>
    confirmedBySession.get(session._id) ?? 0;

  const rows = (sessions.data ?? []).filter(
    (s) => typeFilter === "all" || s.sessionType === typeFilter,
  );

  const columns: TableColumn<AdminSession>[] = [
    {
      key: "programName",
      header: "Program",
      sortable: true,
      sort: byText((s) => s.programName),
      cell: (s) => (
        <NameCell
          href={`/admin/sessions/${s._id}`}
          name={s.programName}
          mobileDetail={`${formatShortDate(s.sessionDate)} · ${formatTime(s.sessionTime)}`}
        />
      ),
    },
    {
      key: "sessionDate",
      header: "Date",
      sortable: true,
      sort: byDate((s) => s.sessionDate),
      hide: { s: true },
      cell: (s) => formatShortDate(s.sessionDate),
    },
    {
      key: "sessionTime",
      header: "Time",
      sortable: true,
      sort: byNumber((s) => minutesOf(s.sessionTime)),
      hide: { s: true },
      cell: (s) => formatTime(s.sessionTime),
    },
    {
      key: "sessionType",
      header: "Type",
      sortable: true,
      sort: byText((s) => s.sessionType),
      hide: { s: true },
      cell: (s) => (
        <Tag size="s" tone={s.sessionType === "daytime" ? "warning" : "accent"}>
          {s.sessionType === "daytime" ? "Daytime" : "Evening"}
        </Tag>
      ),
    },
    {
      key: "meeting",
      header: "Meeting",
      hide: { s: true },
      cell: (s) => {
        const { link, type } = meetingOf(s);
        return link ? (
          <Tag
            size="s"
            tone={type === "zoom" ? "info" : "brand"}
            prefixIcon="video"
          >
            {type === "zoom" ? "Zoom" : "Teams"}
          </Tag>
        ) : (
          <Text textVariant="body-default-s" onBackground="neutral-weak">
            No link
          </Text>
        );
      },
    },
    {
      key: "registrations",
      header: "Registered",
      sortable: true,
      sort: byNumber(countFor),
      cell: (s) => <CapacityCell count={countFor(s)} capacity={s.capacity} />,
    },
  ];

  const exportCsv = (shown: AdminSession[]) => {
    const origin = window.location.origin;
    downloadCsv(
      "sessions",
      [
        "Program",
        "Date",
        "Time",
        "Type",
        "Meeting Type",
        "Meeting Link",
        "Session Page Link",
      ],
      shown.map((s) => {
        const { link, type } = meetingOf(s);
        return [
          s.programName,
          formatDate(s.sessionDate),
          formatTime(s.sessionTime),
          s.sessionType,
          type,
          link,
          `${origin}/allprograms/${s._id}`,
        ];
      }),
    );
  };

  const typeControl = (
    <SegmentedControl
      aria-label="Filter by session type"
      fillWidth={false}
      value={typeFilter}
      onValueChange={(next) => setTypeFilter(next as TypeFilter)}
      buttons={[
        { value: "all", label: "All" },
        { value: "daytime", label: "Daytime" },
        { value: "evening", label: "Evening" },
      ]}
    />
  );

  return (
    <Column gap="16">
      <Row horizontal="between" vertical="center" gap="12" wrap>
        <SegmentedControl
          aria-label="Show sessions as"
          fillWidth={false}
          value={view}
          onValueChange={(next) => setView(next as View)}
          buttons={[
            { value: "table", label: "Table", prefixIcon: "list" },
            { value: "calendar", label: "Calendar", prefixIcon: "calendar" },
          ]}
        />
        {view === "calendar" && typeControl}
      </Row>
      {view === "calendar" ? (
        <SessionsCalendar sessions={rows} countFor={countFor} />
      ) : (
        <AdminTable
          noun="sessions"
          query={sessions}
          allRows={sessions.data}
          rows={rows}
          columns={columns}
          getRowId={(s) => s._id}
          matchSearch={matchSearch}
          emptyIcon="video"
          filtersActive={typeFilter !== "all"}
          onClearFilters={() => setTypeFilter("all")}
          onExport={exportCsv}
          filters={typeControl}
          actions={[
            {
              icon: "edit",
              tooltip: "Edit session",
              onClick: (s) => router.push(`/admin/sessions/${s._id}`),
            },
          ]}
        />
      )}
    </Column>
  );
}
