import Container from "@/components/layout/Container";
import Header from "@/components/Header";
import ChatZipBar from "@/components/upload/ChatZipBar";
import ClientBootLoader from "@/components/layout/ClientBootLoader";

export default function Page() {
  return (
    <ClientBootLoader>
      <Header />
      <main className="pt-12 pb-16 sm:pt-24">
        <Container><ChatZipBar /></Container>
      </main>
    </ClientBootLoader>
  );
}
