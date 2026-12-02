import OnlyOfficeEditor from "../components/OnlyOfficeEditor";

export default function TestDocPage() {
  return (
    <div className="h-screen w-full overflow-hidden">
      <OnlyOfficeEditor noteId="test-123" />
    </div>
  );
}
