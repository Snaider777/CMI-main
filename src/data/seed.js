/**
 * Datos de demostración. Todo es inventado, no son cifras de la universidad.
 * La fecha de corte es fija para que los estados no cambien con el calendario.
 */
export const CUTOFF = '2026-09-30';
export const PERIOD = { start: '2026-01-12', due: '2026-12-11' };
export const MONTHS = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09'];

export const UNITS = [
  'Dirección de Planificación',
  'Dirección Financiera',
  'Dirección de Investigación',
  'Dirección de Tecnología',
  'Registro Académico',
  'Unidad de Atención al Estudiante',
  'Unidad de Formación Continua',
  'Unidad de Proyección Social',
  'Decanato de Ingeniería',
  'Decanato de Economía',
  'Decanato de Ciencias Jurídicas',
  'Escuela de Educación',
];

const node = (id, name, owner, progress, weight, target, children = [], extra = {}) => ({
  id,
  name,
  owner,
  progress,
  weight,
  target,
  include: true,
  start: PERIOD.start,
  due: PERIOD.due,
  children,
  ...extra,
});

export const seedObjectives = () => [
  node('1', 'Diversificar las fuentes de ingreso', 'Dirección Financiera', 0, 10, 'Que el 18% del ingreso venga de fuentes distintas a las cuotas', [
    node('1.1', 'Abrir tres diplomados de formación continua', 'Unidad de Formación Continua', 67, 50, '3 diplomados con cupo lleno'),
    node('1.2', 'Firmar cuatro convenios con fondos compartidos', 'Dirección de Planificación', 50, 35, '4 convenios firmados'),
    node('1.3', 'Alquilar el auditorio en periodos sin clases', 'Dirección Financiera', 20, 15, '12 fechas alquiladas', [], { include: false }),
  ], { perspective: 'financiera', drives: [], history: [4, 9, 15, 24, 31, 38, 45, 52] }),

  node('2', 'Sostener el programa de becas', 'Dirección Financiera', 0, 12, '240 becas activas sin déficit', [
    node('2.1', 'Reservar el fondo anual de becas', 'Dirección Financiera', 100, 40, 'Fondo completo antes del segundo ciclo', [], { due: '2026-07-10' }),
    node('2.2', 'Bajar la mora de cuotas al 12%', 'Dirección Financiera', 72, 60, 'De 19% a 12%'),
  ], { perspective: 'financiera', drives: ['1'], history: [8, 17, 28, 39, 50, 62, 74, 80] }),

  node('3', 'Reducir la deserción del primer año', 'Unidad de Atención al Estudiante', 0, 16, 'De 21% a 14% en la cohorte 2026', [
    node('3.1', 'Dar tutorías de matemática y redacción', 'Unidad de Atención al Estudiante', 0, 45, '600 estudiantes atendidos', [
      node('3.1.1', 'Formar a 24 estudiantes tutores', 'Escuela de Educación', 100, 40, '24 tutores acreditados', [], { due: '2026-04-30' }),
      node('3.1.2', 'Abrir el centro de tutorías por la tarde', 'Unidad de Atención al Estudiante', 58, 60, '4 tardes por semana'),
    ]),
    node('3.2', 'Avisar a tiempo por inasistencia', 'Registro Académico', 64, 35, 'Aviso en la segunda falta seguida'),
    node('3.3', 'Acompañar a quienes trabajan y estudian', 'Decanato de Economía', 41, 20, '180 planes de estudio ajustados'),
  ], { perspective: 'sociedad', drives: ['2'], history: [5, 12, 21, 30, 40, 48, 55, 61] }),

  node('4', 'Ampliar la proyección social en Sonsonate', 'Unidad de Proyección Social', 0, 10, '9 municipios con al menos un proyecto', [
    node('4.1', 'Asesorar a 60 microempresas', 'Decanato de Economía', 88, 50, '60 planes de mejora entregados'),
    node('4.2', 'Hacer jornadas de asistencia legal gratuita', 'Decanato de Ciencias Jurídicas', 83, 50, '12 jornadas al año'),
  ], { perspective: 'sociedad', drives: ['1'], history: [7, 16, 27, 38, 49, 60, 70, 79] }),

  node('5', 'Acercar a los graduados al empleo', 'Dirección de Planificación', 0, 12, '70% con empleo en su área a los 12 meses', [
    node('5.1', 'Firmar 25 cartas de práctica profesional', 'Decanato de Ingeniería', 60, 55, '25 empresas activas'),
    node('5.2', 'Encuestar a la promoción 2025', 'Dirección de Planificación', 30, 45, '80% de respuestas', [], { due: '2026-10-30' }),
  ], { perspective: 'sociedad', drives: ['1'], history: [3, 7, 13, 18, 24, 30, 36, 41] }),

  node('6', 'Actualizar los planes de estudio', 'Dirección de Planificación', 0, 14, '6 planes aprobados para 2027', [
    node('6.1', 'Renovar los planes de ingeniería', 'Decanato de Ingeniería', 75, 60, '4 planes entregados'),
    node('6.2', 'Renovar los planes de educación', 'Escuela de Educación', 68, 40, '2 planes entregados'),
  ], { perspective: 'procesos', drives: ['3', '5'], history: [6, 14, 24, 33, 43, 52, 60, 67] }),

  node('7', 'Publicar más investigación aplicada', 'Dirección de Investigación', 0, 8, '14 artículos y 3 prototipos', [
    node('7.1', 'Abrir la convocatoria interna', 'Dirección de Investigación', 100, 30, '10 proyectos con fondos', [], { due: '2026-05-15' }),
    node('7.2', 'Enviar 14 artículos a revista', 'Dirección de Investigación', 36, 70, '14 artículos enviados'),
  ], { perspective: 'procesos', drives: ['4', '5'], history: [2, 8, 17, 28, 37, 42, 47, 51] }),

  node('8', 'Pasar los trámites académicos a línea', 'Registro Académico', 0, 8, '9 de 10 trámites sin ir a ventanilla', [
    node('8.1', 'Emitir constancias con firma digital', 'Registro Académico', 92, 50, '100% de las constancias'),
    node('8.2', 'Inscribir materias en línea', 'Dirección de Tecnología', 81, 50, '85% de la matrícula'),
  ], { perspective: 'procesos', drives: ['3'], history: [6, 15, 27, 41, 53, 65, 74, 81] }),

  node('9', 'Formar al personal docente', 'Escuela de Educación', 0, 6, '120 docentes con curso aprobado', [
    node('9.1', 'Curso de enseñanza semipresencial', 'Escuela de Educación', 85, 60, '120 docentes', [], { due: '2026-11-20' }),
    node('9.2', 'Observación de clases entre pares', 'Decanato de Economía', 60, 40, '2 observaciones por docente'),
  ], { perspective: 'aprendizaje', drives: ['6', '7'], history: [5, 13, 24, 35, 45, 55, 63, 70] }),

  node('10', 'Modernizar laboratorios y red', 'Dirección de Tecnología', 0, 4, '5 laboratorios y red al doble', [
    node('10.1', 'Equipar el laboratorio de industria 4.0', 'Decanato de Ingeniería', 45, 55, '18 puestos equipados', [], { due: '2026-09-15' }),
    node('10.2', 'Duplicar el ancho de banda del campus', 'Dirección de Tecnología', 40, 45, 'De 500 a 1000 Mb'),
  ], { perspective: 'aprendizaje', drives: ['7', '8'], history: [2, 6, 11, 17, 22, 28, 34, 39] }),
];

export const seedTasks = () => [
  { id: 't1', title: 'Recibir los equipos del laboratorio de industria 4.0', objectiveId: '10.1', owner: 'Decanato de Ingeniería', due: '2026-09-22', doneAt: null },
  { id: 't2', title: 'Llamar a graduados que no respondieron la encuesta', objectiveId: '5.2', owner: 'Dirección de Planificación', due: '2026-10-02', doneAt: null },
  { id: 't3', title: 'Revisar los artículos del grupo de agronegocios', objectiveId: '7.2', owner: 'Dirección de Investigación', due: '2026-10-05', doneAt: null },
  { id: 't4', title: 'Publicar el horario de tutorías del parcial', objectiveId: '3.1.2', owner: 'Unidad de Atención al Estudiante', due: '2026-10-08', doneAt: null },
  { id: 't5', title: 'Enviar el tercer convenio a revisión legal', objectiveId: '1.2', owner: 'Decanato de Ciencias Jurídicas', due: '2026-10-15', doneAt: null },
  { id: 't6', title: 'Cerrar notas del segundo grupo docente', objectiveId: '9.1', owner: 'Escuela de Educación', due: '2026-10-23', doneAt: null },
  { id: 't7', title: 'Probar la inscripción en línea con 50 estudiantes', objectiveId: '8.2', owner: 'Dirección de Tecnología', due: '2026-11-06', doneAt: null },
  { id: 't8', title: 'Acreditar a los 24 tutores', objectiveId: '3.1.1', owner: 'Escuela de Educación', due: '2026-04-30', doneAt: '2026-04-28' },
  { id: 't9', title: 'Publicar los resultados de la convocatoria', objectiveId: '7.1', owner: 'Dirección de Investigación', due: '2026-05-15', doneAt: '2026-05-12' },
  { id: 't10', title: 'Aprobar el fondo de becas del segundo ciclo', objectiveId: '2.1', owner: 'Dirección Financiera', due: '2026-07-10', doneAt: '2026-07-08' },
  { id: 't11', title: 'Entregar la jornada legal de septiembre', objectiveId: '4.2', owner: 'Decanato de Ciencias Jurídicas', due: '2026-09-12', doneAt: '2026-09-12' },
];

export const PERMISSIONS = [
  { id: 'crear', label: 'Crear objetivos', hint: 'Objetivos principales y sub objetivos' },
  { id: 'editar', label: 'Editar objetivos', hint: 'Avance, peso, fechas y responsable' },
  { id: 'eliminar', label: 'Eliminar objetivos', hint: 'Se puede deshacer al momento' },
  { id: 'tareas', label: 'Gestionar tareas', hint: 'Crear, terminar y reabrir' },
  { id: 'usuarios', label: 'Gestionar usuarios', hint: 'Crear cuentas y cambiar permisos' },
];

export const seedRoles = () => [
  { id: 'admin', name: 'Administración', description: 'Lleva el plan completo', permissions: ['crear', 'editar', 'eliminar', 'tareas', 'usuarios'] },
  { id: 'editor', name: 'Responsable', description: 'Actualiza los objetivos de su unidad', permissions: ['editar', 'tareas'] },
  { id: 'lector', name: 'Consulta', description: 'Solo mira el avance', permissions: [] },
];

export const seedUsers = () => [
  { id: 'u1', name: 'Dirección de Planificación', email: 'planificacion@ejemplo.edu', role: 'admin', active: true },
  { id: 'u2', name: 'Decanato de Ingeniería', email: 'ingenieria@ejemplo.edu', role: 'editor', active: true },
  { id: 'u3', name: 'Auditoría externa', email: 'auditoria@ejemplo.edu', role: 'lector', active: true },
  { id: 'u4', name: 'Unidad de Proyección Social', email: 'proyeccion@ejemplo.edu', role: 'editor', active: false },
];

export const seedActivity = () => [
  { id: 'a1', objectiveId: '10.1', at: '2026-09-28T15:10:00Z', actor: 'Decanato de Ingeniería', type: 'nota', text: 'El proveedor movió la entrega de los tornos dos semanas.' },
  { id: 'a2', objectiveId: '8.1', at: '2026-09-25T16:40:00Z', actor: 'Registro Académico', type: 'avance', from: 86, to: 92 },
  { id: 'a3', objectiveId: '4.2', at: '2026-09-12T21:05:00Z', actor: 'Decanato de Ciencias Jurídicas', type: 'avance', from: 75, to: 83 },
  { id: 'a4', objectiveId: '5.2', at: '2026-09-10T14:20:00Z', actor: 'Dirección de Planificación', type: 'nota', text: 'Solo ha respondido el 24% de la promoción.' },
  { id: 'a5', objectiveId: '3.1.2', at: '2026-08-29T17:00:00Z', actor: 'Unidad de Atención al Estudiante', type: 'avance', from: 45, to: 58 },
  { id: 'a6', objectiveId: '7.2', at: '2026-08-20T19:30:00Z', actor: 'Dirección de Investigación', type: 'avance', from: 29, to: 36 },
  { id: 'a7', objectiveId: '6.1', at: '2026-08-14T15:45:00Z', actor: 'Decanato de Ingeniería', type: 'avance', from: 60, to: 75 },
  { id: 'a8', objectiveId: '2.1', at: '2026-07-08T16:15:00Z', actor: 'Dirección Financiera', type: 'avance', from: 80, to: 100 },
];

export const seedNotifications = () => [
  { id: 'n1', at: '2026-09-29T14:00:00Z', tone: 'danger', text: 'Venció el laboratorio de industria 4.0 con 45% de avance.', to: '/objetivo/10.1', read: false },
  { id: 'n2', at: '2026-09-28T15:10:00Z', tone: 'brand', text: 'Decanato de Ingeniería dejó una nota en el objetivo 10.1.', to: '/objetivo/10.1/actividad', read: false },
  { id: 'n3', at: '2026-09-25T16:40:00Z', tone: 'ok', text: 'Las constancias con firma digital llegaron al 92%.', to: '/objetivo/8.1', read: false },
  { id: 'n4', at: '2026-09-10T14:20:00Z', tone: 'warn', text: 'La encuesta a graduados va por debajo del plan.', to: '/objetivo/5.2', read: true },
  { id: 'n5', at: '2026-07-08T16:15:00Z', tone: 'ok', text: 'El fondo anual de becas quedó completo.', to: '/objetivo/2.1', read: true },
];

export const seedState = () => ({
  version: 1,
  cutoff: CUTOFF,
  objectives: seedObjectives(),
  usedIds: [],
  tasks: seedTasks(),
  users: seedUsers(),
  roles: seedRoles(),
  activity: seedActivity(),
  notifications: seedNotifications(),
});
