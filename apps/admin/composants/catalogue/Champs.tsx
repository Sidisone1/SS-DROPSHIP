import { traducteur } from '@ss-dropship/i18n';

const t = traducteur('fr');

export interface OptionChoix {
  id: string;
  libelle: string;
}

export interface ValeursProduit {
  titre?: string;
  description?: string | null;
  categorieId?: string;
  fournisseurId?: string | null;
  prixIndicatif?: number | null;
  devise?: string | null;
  variantes?: unknown;
  medias?: string[];
  misEnAvant?: boolean;
}

export function ChampsProduit({
  valeurs = {},
  categories,
  fournisseurs,
}: {
  valeurs?: ValeursProduit;
  categories: OptionChoix[];
  fournisseurs: OptionChoix[];
}) {
  const variantes = Array.isArray(valeurs.variantes) ? (valeurs.variantes as string[]).join(', ') : '';
  return (
    <>
      <label>
        {t('admin.catalogue.champ.titre')}
        <input name="titre" required minLength={2} maxLength={200} defaultValue={valeurs.titre} />
      </label>
      <label>
        {t('admin.catalogue.champ.description')}
        <textarea name="description" rows={3} maxLength={5000} defaultValue={valeurs.description ?? ''} />
      </label>
      <div className="deux-colonnes">
        <label>
          {t('admin.catalogue.champ.categorie')}
          <select name="categorieId" required defaultValue={valeurs.categorieId ?? ''}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.libelle}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('admin.catalogue.champ.fournisseur')}
          <select name="fournisseurId" required defaultValue={valeurs.fournisseurId ?? ''}>
            {fournisseurs.map((f) => (
              <option key={f.id} value={f.id}>
                {f.libelle}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="deux-colonnes">
        <label>
          {t('admin.catalogue.champ.prix')}
          <input name="prixIndicatif" inputMode="numeric" defaultValue={valeurs.prixIndicatif ?? ''} />
        </label>
        <label>
          {t('admin.catalogue.champ.devise')}
          <input name="devise" maxLength={3} defaultValue={valeurs.devise ?? 'XOF'} />
        </label>
      </div>
      <label>
        {t('admin.catalogue.champ.variantes')}
        <input name="variantes" defaultValue={variantes} />
      </label>
      <label>
        {t('admin.catalogue.champ.medias')}
        <textarea name="medias" rows={2} defaultValue={(valeurs.medias ?? []).join('\n')} />
      </label>
      <label className="case">
        <input type="checkbox" name="misEnAvant" defaultChecked={valeurs.misEnAvant ?? false} />
        {t('admin.catalogue.champ.misEnAvant')}
      </label>
    </>
  );
}

export interface ValeursFournisseur {
  nom?: string;
  paysOrigine?: string;
  ville?: string | null;
  categories?: string[];
  delaiMoyenJours?: number | null;
  contactInterne?: Record<string, string> | null;
}

export function ChampsFournisseur({ valeurs = {} }: { valeurs?: ValeursFournisseur }) {
  const contact = Object.entries(valeurs.contactInterne ?? {})
    .map(([cle, v]) => `${cle} : ${v}`)
    .join('\n');
  return (
    <>
      <label>
        {t('admin.catalogue.champ.nom')}
        <input name="nom" required minLength={2} maxLength={120} defaultValue={valeurs.nom} />
      </label>
      <div className="deux-colonnes">
        <label>
          {t('admin.catalogue.champ.pays')}
          <input name="paysOrigine" required maxLength={2} defaultValue={valeurs.paysOrigine} />
        </label>
        <label>
          {t('admin.catalogue.champ.ville')}
          <input name="ville" maxLength={120} defaultValue={valeurs.ville ?? ''} />
        </label>
      </div>
      <div className="deux-colonnes">
        <label>
          {t('admin.catalogue.champ.categories')}
          <input name="categories" defaultValue={(valeurs.categories ?? []).join(', ')} />
        </label>
        <label>
          {t('admin.catalogue.champ.delai')}
          <input name="delaiMoyenJours" inputMode="numeric" defaultValue={valeurs.delaiMoyenJours ?? ''} />
        </label>
      </div>
      <label>
        {t('admin.catalogue.champ.contact')}
        <textarea name="contactInterne" rows={3} defaultValue={contact} />
      </label>
    </>
  );
}
