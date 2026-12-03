import React, { useEffect, useRef } from "react";
import { useRouter } from "next/router";
import { useSessaoUsuario } from "@/contexts/SessaoContext";
import { rotaEhPublica, usuarioPodeAcessarRota } from "@/services/permissoes";

export default function RouteGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { autenticado, perfil, carregando } = useSessaoUsuario();
  const redirecionandoParaRef = useRef<string | null>(null);

  const ehRotaPublica = rotaEhPublica(router.pathname);
  const autorizado =
    ehRotaPublica ||
    (!carregando &&
      autenticado &&
      usuarioPodeAcessarRota(perfil, router.pathname));

  useEffect(() => {
    redirecionandoParaRef.current = null;
  }, [router.asPath]);

  useEffect(() => {
    if (!router.isReady || ehRotaPublica || carregando) {
      return;
    }

    if (!autorizado && redirecionandoParaRef.current !== router.asPath) {
      redirecionandoParaRef.current = router.asPath;
      void router.replace("/login");
    }
  }, [autorizado, carregando, ehRotaPublica, router]);

  if (ehRotaPublica) {
    return <>{children}</>;
  }

  if (!router.isReady || carregando || !autorizado) {
    return null;
  }

  return <>{children}</>;
}
