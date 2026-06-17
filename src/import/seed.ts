import { existsSync, readdirSync, readFileSync, statSync } from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/** Dossiers de langue reconnus dans chaque khassida. */
const LANG_FOLDERS = {
  Arabic: 'arabic',
  French: 'french',
  English: 'english',
  Italian: 'italian',
  Trans: 'transcription',
} as const;

type LangKey = keyof typeof LANG_FOLDERS;

interface ImportOptions {
  dataDir: string;
  khassidaFilter?: string;
  dryRun: boolean;
}

interface ParsedArgs {
  dataDir: string;
  khassida?: string;
  dryRun: boolean;
}

function parseArgs(argv: string[]): ParsedArgs {
  let dataDir = path.resolve(process.cwd(), 'data');
  let khassida: string | undefined;
  let dryRun = false;

  for (const arg of argv) {
    if (arg.startsWith('--dataDir=')) {
      dataDir = path.resolve(arg.split('=')[1] ?? dataDir);
    } else if (arg.startsWith('--khassida=')) {
      khassida = arg.split('=')[1];
    } else if (arg === '--dry-run') {
      dryRun = true;
    }
  }

  return { dataDir, khassida, dryRun };
}

function dossierVersSlug(nomDossier: string): string {
  return nomDossier.trim().toLowerCase().replace(/_/g, '-');
}

function slugVersTitreLatin(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function lireLignesFichier(filePath: string): string[] {
  const raw = readFileSync(filePath, 'utf8');
  return raw.split(/\r?\n/);
}

function trouverFichierTxt(dossierLangue: string): string | null {
  if (!existsSync(dossierLangue)) return null;
  const fichiers = readdirSync(dossierLangue).filter((f) => f.toLowerCase().endsWith('.txt'));
  if (fichiers.length === 0) return null;
  return path.join(dossierLangue, fichiers[0]);
}

function afficherStatutLangue(lang: LangKey, present: boolean) {
  const icon = present ? '✅' : '⬜';
  console.log(`    ${icon} ${lang}`);
}

async function importerKhassida(
  dossierKhassida: string,
  nomDossier: string,
  options: ImportOptions,
) {
  const slug = dossierVersSlug(nomDossier);
  console.log(`\n📖 Khassida: ${nomDossier} (slug: ${slug})`);

  const chemins: Partial<Record<LangKey, string | null>> = {};
  for (const lang of Object.keys(LANG_FOLDERS) as LangKey[]) {
    const dossier = path.join(dossierKhassida, lang);
    chemins[lang] = trouverFichierTxt(dossier);
    afficherStatutLangue(lang, Boolean(chemins[lang]));
  }

  const fichierArabe = chemins.Arabic;
  if (!fichierArabe) {
    console.warn(`  ⚠️  Texte arabe absent — khassida ignoré.`);
    return { imported: false, verseCount: 0 };
  }

  const lignesArabe = lireLignesFichier(fichierArabe);
  if (lignesArabe.length === 0 || lignesArabe.every((l) => !l.trim())) {
    console.warn(`  ⚠️  Fichier arabe vide — khassida ignoré.`);
    return { imported: false, verseCount: 0 };
  }

  const lignesFr = chemins.French ? lireLignesFichier(chemins.French) : [];
  const lignesEn = chemins.English ? lireLignesFichier(chemins.English) : [];
  const lignesIt = chemins.Italian ? lireLignesFichier(chemins.Italian) : [];
  const lignesTr = chemins.Trans ? lireLignesFichier(chemins.Trans) : [];

  const hasTranslationFr = lignesFr.some((l) => l.trim().length > 0);
  const hasTranslationEn = lignesEn.some((l) => l.trim().length > 0);
  const hasTranslationIt = lignesIt.some((l) => l.trim().length > 0);
  const hasTranscription = lignesTr.some((l) => l.trim().length > 0);

  const versesData = lignesArabe.map((arabicText, index) => ({
    verseNumber: index + 1,
    arabicText: arabicText.trimEnd(),
    transcriptionText: lignesTr[index]?.trim() || null,
    translationFr: lignesFr[index]?.trim() || null,
    translationEn: lignesEn[index]?.trim() || null,
    translationIt: lignesIt[index]?.trim() || null,
  }));

  const khassidaData = {
    slug,
    titleLatin: slugVersTitreLatin(slug),
    titleArabic: versesData[0]?.arabicText.slice(0, 120) || null,
    hasTranslationFr,
    hasTranslationEn,
    hasTranslationIt,
    hasTranscription,
    totalVerses: versesData.length,
  };

  console.log(`  → ${versesData.length} verset(s) détecté(s)`);

  if (options.dryRun) {
    console.log(`  🔸 [dry-run] Aucune écriture en base.`);
    return { imported: true, verseCount: versesData.length };
  }

  const khassida = await prisma.khassida.upsert({
    where: { slug },
    create: khassidaData,
    update: {
      ...khassidaData,
      updatedAt: new Date(),
    },
  });

  await prisma.verse.deleteMany({ where: { khassidaId: khassida.id } });
  await prisma.verse.createMany({
    data: versesData.map((v) => ({
      khassidaId: khassida.id,
      ...v,
    })),
  });

  console.log(`  ✅ Importé en base (id: ${khassida.id})`);
  return { imported: true, verseCount: versesData.length };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const options: ImportOptions = {
    dataDir: args.dataDir,
    khassidaFilter: args.khassida,
    dryRun: args.dryRun,
  };

  console.log('═══════════════════════════════════════════');
  console.log('  Khassida API — Import des textes');
  console.log('═══════════════════════════════════════════');
  console.log(`  Dossier données : ${options.dataDir}`);
  console.log(`  Mode            : ${options.dryRun ? 'dry-run' : 'écriture'}`);
  if (options.khassidaFilter) {
    console.log(`  Filtre          : ${options.khassidaFilter}`);
  }

  if (!existsSync(options.dataDir)) {
    console.error(`\n❌ Dossier introuvable: ${options.dataDir}`);
    process.exit(1);
  }

  const dossiers = readdirSync(options.dataDir).filter((name) => {
    const full = path.join(options.dataDir, name);
    return statSync(full).isDirectory() && !name.startsWith('.');
  });

  const cibles = options.khassidaFilter
    ? dossiers.filter(
        (d) =>
          d.toLowerCase() === options.khassidaFilter!.toLowerCase() ||
          dossierVersSlug(d) === dossierVersSlug(options.khassidaFilter!),
      )
    : dossiers;

  if (cibles.length === 0) {
    console.warn('\n⚠️  Aucun dossier khassida trouvé.');
    process.exit(0);
  }

  let importedCount = 0;
  let totalVerses = 0;

  for (const nom of cibles) {
    const result = await importerKhassida(path.join(options.dataDir, nom), nom, options);
    if (result.imported) {
      importedCount++;
      totalVerses += result.verseCount;
    }
  }

  if (!options.dryRun) {
    const dbKhassidas = await prisma.khassida.count();
    const dbVerses = await prisma.verse.count();
    console.log('\n═══════════════════════════════════════════');
    console.log('  Résumé final');
    console.log('═══════════════════════════════════════════');
    console.log(`  Khassidas importés cette session : ${importedCount}`);
    console.log(`  Versets importés cette session   : ${totalVerses}`);
    console.log(`  Total en base — khassidas          : ${dbKhassidas}`);
    console.log(`  Total en base — versets            : ${dbVerses}`);
  } else {
    console.log('\n═══════════════════════════════════════════');
    console.log(`  [dry-run] ${importedCount} khassida(s), ${totalVerses} verset(s) simulés.`);
    console.log('═══════════════════════════════════════════');
  }
}

main()
  .catch((err) => {
    console.error('\n❌ Erreur import:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
