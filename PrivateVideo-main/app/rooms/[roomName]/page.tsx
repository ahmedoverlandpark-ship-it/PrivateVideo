import { PageClientImpl } from './PageClientImpl';
export default async function Page({ params }: { params: Promise<{ roomName: string }> }) {
  const { roomName } = await params;
  return <PageClientImpl roomName={roomName} />;
}
