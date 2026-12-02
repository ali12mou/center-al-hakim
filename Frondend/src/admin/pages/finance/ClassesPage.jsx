import ListPage from "../../components/ListPage.jsx";
import { StatusPill } from "../../components/ui.jsx";
import { useLookup } from "../../hooks/useRemote.js";
import { SHIFTS, WEEKDAYS } from "../../lib/format.js";

// Horaires proposés par créneau (modifiables dans le formulaire).
const SHIFT_TIMES = {
  matin: ["07:30", "12:30"],
  "apres-midi": ["13:00", "17:00"],
  soir: ["17:30", "21:30"],
  journee: ["08:00", "17:00"],
};
const STATUS = { planned: "En préparation", open: "En cours", closed: "Terminée" };
const STATUS_TONE = { planned: "planned", open: "active", closed: "inactive" };
const DAY_ORDER = [6, 0, 1, 2, 3, 4, 5];

const shiftPicker = {
  key: "shift",
  label: "Créneau",
  type: "custom",
  default: "matin",
  render: ({ value, setValue }) => (
    <select
      value={value}
      onChange={(event) => {
        setValue("shift", event.target.value);
        const [start, end] = SHIFT_TIMES[event.target.value];
        setValue("startTime", start);
        setValue("endTime", end);
      }}
    >
      {Object.entries(SHIFTS).map(([key, label]) => (
        <option key={key} value={key}>
          {label}
        </option>
      ))}
    </select>
  ),
};

function TeacherPicker({ value = [], onChange }) {
  const teachers = useLookup("staff", "kind=teacher&active=1");
  if (!teachers.length)
    return <small>Aucun enseignant actif. Ajoutez-les dans Ressources humaines › Enseignants.</small>;
  const toggle = (id) => onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);
  return (
    <div className="weekday-picker" role="group" aria-label="Enseignants">
      {teachers.map((teacher) => {
        const active = value.includes(teacher._id);
        return (
          <button
            type="button"
            key={teacher._id}
            aria-pressed={active}
            className={active ? "active" : ""}
            onClick={() => toggle(teacher._id)}
            title={teacher.specialty || teacher.position || ""}
          >
            {teacher.fullName}
          </button>
        );
      })}
    </div>
  );
}

const fields = [
  { type: "heading", label: "Formation et classe" },
  { key: "courseId", label: "Formation", type: "lookup", lookup: "courses", valueKey: "id", required: true, placeholder: "— Choisir une formation —" },
  { key: "name", label: "Nom de la classe", required: true, placeholder: "Ex. : Anglais A1 – groupe matin" },
  { key: "capacity", label: "Nombre de places", type: "number", min: 1, maxValue: 500, step: 1, required: true, default: 20 },
  { key: "status", label: "Statut", type: "select", options: Object.entries(STATUS), default: "planned" },
  { type: "heading", label: "Horaires", hint: "Le créneau propose des heures que vous pouvez ajuster." },
  shiftPicker,
  { key: "startTime", label: "Heure de début", type: "time", default: "07:30" },
  { key: "endTime", label: "Heure de fin", type: "time", default: "12:30" },
  { key: "days", label: "Jours de cours", type: "weekdays" },
  { key: "room", label: "Salle", placeholder: "Ex. : Salle 3" },
  { key: "startDate", label: "Date de début", type: "date" },
  { key: "endDate", label: "Date de fin", type: "date" },
  { type: "heading", label: "Enseignants" },
  { key: "teacherIds", label: "Enseignants affectés", type: "custom", default: [], render: ({ value, set }) => <TeacherPicker value={value} onChange={set} /> },
  { key: "notes", label: "Notes", type: "textarea" },
];

const daysLabel = (days = []) =>
  days.length ? DAY_ORDER.filter((day) => days.includes(day)).map((day) => WEEKDAYS[day]).join(", ") : "—";

export default function ClassesPage() {
  return (
    <ListPage
      kicker="FINANCES · CLASSES"
      title="Classes"
      description="Créez les classes d’une formation : nombre de places, créneau (matin, après-midi, soir) et enseignants affectés."
      endpoint="/finance/classes"
      section="finance.classes"
      search="Nom de la classe, salle…"
      createLabel="Nouvelle classe"
      exportName="classes"
      filters={[
        { key: "shift", label: "Créneau", options: [["", "Tous les créneaux"], ...Object.entries(SHIFTS)] },
        { key: "status", label: "Statut", options: [["", "Tous les statuts"], ...Object.entries(STATUS)] },
      ]}
      deleteConfirm={(item) => `Supprimer la classe « ${item.name} » ?`}
      columns={[
        { label: "Classe", render: (item) => <strong>{item.name}</strong>, csv: (item) => item.name },
        { label: "Formation", render: (item) => item.courseTitle || item.courseId, csv: (item) => item.courseTitle || item.courseId },
        { label: "Places", align: "right", render: (item) => item.capacity, csv: (item) => item.capacity },
        {
          label: "Créneau",
          render: (item) => (
            <>
              {SHIFTS[item.shift] || item.shift}
              {item.startTime && <small className="muted"> · {item.startTime}–{item.endTime}</small>}
            </>
          ),
          csv: (item) => `${SHIFTS[item.shift] || item.shift} ${item.startTime || ""}-${item.endTime || ""}`,
        },
        { label: "Jours", render: (item) => daysLabel(item.days), csv: (item) => daysLabel(item.days) },
        {
          label: "Enseignants",
          render: (item) => item.teacherIds?.map((teacher) => teacher.fullName).join(", ") || "—",
          csv: (item) => item.teacherIds?.map((teacher) => teacher.fullName).join(", ") || "",
        },
        { label: "Statut", render: (item) => <StatusPill status={STATUS_TONE[item.status]} label={STATUS[item.status]} />, csv: (item) => STATUS[item.status] },
      ]}
      form={{
        title: "classe",
        wide: true,
        fields,
        // Les enseignants arrivent peuplés ({ _id, fullName }) : on garde les identifiants.
        initial: (record) => ({ ...record, teacherIds: (record.teacherIds || []).map((teacher) => teacher._id || teacher) }),
      }}
    />
  );
}
