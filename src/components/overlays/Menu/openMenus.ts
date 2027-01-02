interface OpenMenu {
  close: () => void;
  /** Quem recebe o foco quando o menu fecha. */
  returnFocus: () => HTMLElement | null | undefined;
}

/** Menus abertos, pelo dono: o menu de contexto fecha o que estiver aberto, que ignora o botão direito. */
export const openMenus = new Map<string, OpenMenu>();
