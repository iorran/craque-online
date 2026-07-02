"use client";
import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function Home() {
  const { status } = useSession();
  const router = useRouter();
  useEffect(() => {
    if (status === "authenticated") router.replace("/painel");
  }, [status, router]);
  return (
    <div className="hero">
      <h1>Craque <em>Online</em></h1>
      <p>
        Escale seu time, tranque sua tática e desafie seus amigos — cada um entra com a
        própria conta Google. Quem aceita o desafio decide a partida na hora, e o resultado
        fica registrado para os dois. Clubes e jogadores 100% fictícios.
      </p>
      <button className="primary" style={{ fontSize: 16, padding: "12px 26px" }}
        onClick={() => signIn("google", { callbackUrl: "/painel" })}>
        Entrar com Google
      </button>
      <p className="notice" style={{ marginTop: 26 }}>
        Todos veem exatamente os mesmos 16 elencos. A escalação do desafiante fica
        escondida até a bola rolar, e a partida é decidida no servidor — ninguém rerola o placar.
      </p>
    </div>
  );
}
