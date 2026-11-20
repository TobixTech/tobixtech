-- Store editor-created vector diagrams for graph questions; render only reviewed records.
alter table public.practice_question_visuals add column if not exists svg_markup text;
alter table public.practice_question_visuals add constraint visual_math_svg_size check(svg_markup is null or length(svg_markup) <= 30000);
