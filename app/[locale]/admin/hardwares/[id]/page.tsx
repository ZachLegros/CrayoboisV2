import HardwareDetails from "./hardware-details";

export default async function Hardware({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <HardwareDetails hardwareId={id} />;
}
