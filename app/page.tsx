import FileUpload from "@/components/FileUpload";

export default function Home() {
  return (
    <div className="flex flex-col h-screen items-center justify-center">
      <h1>Home</h1>
      <FileUpload />
    </div>
  );
}
