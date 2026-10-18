"use client";

import ListView from "@/components/admin/ListView";
import { Flag, Truncated, type Column } from "@/components/admin/DataTable";
import { Field, Prose, Section } from "@/components/admin/DetailPanel";
import EmailStatusField from "@/components/admin/EmailStatusField";
import { formatDateTime } from "@/lib/admin/formatDate";
import type {
  SkillAssessmentDetail,
  SkillAssessmentListItem,
} from "@/lib/admin/adminApi";

const columns: Column<SkillAssessmentListItem>[] = [
  {
    key: "createdAt",
    header: "Received",
    width: "11rem",
    render: (row) => formatDateTime(row.createdAt),
  },
  { key: "name", header: "Name", render: (row) => <Truncated value={row.name} /> },
  { key: "email", header: "Email", render: (row) => <Truncated value={row.email} /> },
  { key: "ability", header: "Ability", render: (row) => <Truncated value={row.ability} /> },
  {
    key: "years",
    header: "Years",
    width: "7rem",
    render: (row) => <Truncated value={row.yearsExperience} />,
  },
  { key: "fitness", header: "Fitness", render: (row) => <Truncated value={row.fitness} /> },
];

export default function SkillAssessmentsView() {
  return (
    <ListView<SkillAssessmentListItem, SkillAssessmentDetail>
      resource="skill-assessments"
      title="Skill assessments"
      blurb="Self-reported experience, for matching a climber to an expedition."
      columns={columns}
      defaultSort="createdAt"
      sorts={[
        { value: "createdAt", label: "Received" },
        { value: "name", label: "Name" },
        { value: "ability", label: "Ability" },
      ]}
      searchHint="Name or email"
      emptyTitle="No assessments match this view."
      emptyHint="Clear the filters, or widen the date range."
      detailTitle={(detail) => detail.name}
      renderDetail={(detail) => (
        <>
          <Section title="Climber">
            <Field label="Received">{formatDateTime(detail.createdAt)}</Field>
            <Field label="Name">{detail.name}</Field>
            <Field label="Email">
              <a href={`mailto:${detail.email}`}>{detail.email}</a>
            </Field>
            <Field label="Ability">{detail.ability}</Field>
            <Field label="Years climbing">{detail.yearsExperience}</Field>
            <Field label="Avalanche training">{detail.avalancheTraining}</Field>
            <Field label="Max elevation">{detail.maxElevation}</Field>
            <Field label="Fitness">{detail.fitness}</Field>
          </Section>

          <Section title="Skills">
            {/*
              Each answer is shown against the label as it was worded when the
              form was submitted, not against today's. The backend pairs them
              for exactly that reason — see its serializers.
            */}
            {detail.skills.length === 0 ? (
              <p className="font-sans text-[12.5px] text-t-muted">None recorded.</p>
            ) : (
              detail.skills.map((skill) => (
                <Field key={skill.label} label="">
                  <span className="flex items-start gap-3">
                    <Flag on={skill.checked} />
                    <span>{skill.label}</span>
                  </span>
                </Field>
              ))
            )}
          </Section>

          <Section title="Notes">
            <Prose value={detail.notes} />
          </Section>

          <EmailStatusField status={detail.emailStatus} origin={detail.origin} />
        </>
      )}
    />
  );
}
