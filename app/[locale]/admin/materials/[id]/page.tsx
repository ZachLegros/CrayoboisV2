import MaterialDetails from "./material-details";

export default async function Material({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <MaterialDetails materialId={id} />;
}
