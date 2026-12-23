import {
  formatPlateEdtfDate,
  getRightsPresetInfo,
  getSafeExternalUrl,
} from '../src/data/reformasiArchive.ts';
import type {
  ArchivePlate,
  ArchiveProfile,
  StrainCluster,
} from '../src/data/reformasiArchive.ts';

function resolveAbsoluteAssetUrl(imagePath: string | undefined, originBaseUrl: string): string | undefined {
  if (!imagePath) return undefined;
  const trimmed = imagePath.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) {
    return getSafeExternalUrl(trimmed);
  }
  if (trimmed.startsWith('/')) {
    return originBaseUrl ? `${originBaseUrl}${trimmed}` : trimmed;
  }
  return undefined;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const JSONLD_CONTEXT = {
  '@vocab': 'https://schema.org/',
  dcterms: 'http://purl.org/dc/terms/',
  edtf: 'http://id.loc.gov/datatypes/edtf/',
} as const;

export function buildPlateJsonLdNode(
  plate: ArchivePlate,
  cluster: StrainCluster | undefined,
  originBaseUrl = ''
): Record<string, unknown> {
  const edtfDate = formatPlateEdtfDate(plate);
  const rightsInfo = getRightsPresetInfo(plate.rightsUri, plate.repository);
  const safeOriginUrl = getSafeExternalUrl(plate.sourceUrl);
  const resolvedImage = resolveAbsoluteAssetUrl(plate.imagePath, originBaseUrl);

  const alternateNames = Array.from(
    new Set(
      [plate.sloganId, plate.sloganEn]
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && s.toLowerCase() !== plate.title.trim().toLowerCase())
    )
  );

  const recordId = originBaseUrl
    ? `${originBaseUrl}/api/plates/${encodeURIComponent(plate.id)}.jsonld`
    : `/api/plates/${encodeURIComponent(plate.id)}.jsonld`;

  return {
    '@id': recordId,
    '@type': ['VisualArtwork', 'CreativeWork'],
    identifier: plate.catalogCode,
    'dcterms:identifier': plate.catalogCode,
    name: plate.title,
    'dcterms:title': plate.title,
    ...(alternateNames.length > 0
      ? {
          alternateName: alternateNames,
          'dcterms:alternative': alternateNames,
        }
      : {}),
    description: plate.description,
    'dcterms:description': plate.description,
    creator: {
      '@type': 'Organization',
      name: plate.collective,
    },
    'dcterms:creator': plate.collective,
    artMedium: plate.medium,
    'dcterms:medium': plate.medium,
    size: plate.dimensions,
    'dcterms:extent': plate.dimensions,
    spatialCoverage: {
      '@type': 'Place',
      name: plate.city,
    },
    'dcterms:spatial': plate.city,
    dateCreated: edtfDate,
    'dcterms:created': {
      '@value': edtfDate,
      '@type': 'edtf:EDTF',
    },
    publisher: {
      '@type': 'Organization',
      name: plate.repository,
    },
    'dcterms:publisher': plate.repository,
    license: rightsInfo.uri,
    'dcterms:license': { '@id': rightsInfo.uri },
    'dcterms:rights': rightsInfo.uri,
    'dcterms:rightsHolder': plate.repository,
    ...(safeOriginUrl
      ? {
          sameAs: safeOriginUrl,
          'dcterms:source': { '@id': safeOriginUrl },
        }
      : {}),
    ...(resolvedImage
      ? {
          image: resolvedImage,
        }
      : {}),
    isPartOf: {
      '@type': 'Collection',
      identifier: plate.clusterId,
      name: cluster?.archiveTitle ?? plate.clusterId,
      alternateName: cluster?.archiveLabel,
    },
    'dcterms:isPartOf': cluster?.archiveTitle ?? plate.clusterId,
  };
}

export function buildPlateJsonLd(
  plate: ArchivePlate,
  cluster: StrainCluster | undefined,
  profile: ArchiveProfile,
  originBaseUrl = ''
): Record<string, unknown> {
  const node = buildPlateJsonLdNode(plate, cluster, originBaseUrl);
  return {
    '@context': JSONLD_CONTEXT,
    ...node,
    inLanguage: ['id', 'en'],
    copyrightHolder: {
      '@type': 'Organization',
      name: plate.repository,
    },
    isBasedOn: {
      '@type': 'Collection',
      name: profile.siteTitle,
      curator: profile.curatorName,
    },
  };
}

export function buildArchiveDublinCoreJsonLd(
  profile: ArchiveProfile,
  clusters: StrainCluster[],
  plates: ArchivePlate[],
  originBaseUrl = ''
): Record<string, unknown> {
  const clusterById = new Map(clusters.map((c) => [c.id, c]));
  const collectionId = originBaseUrl
    ? `${originBaseUrl}/api/archive/export-dublincore`
    : '/api/archive/export-dublincore';

  const collectionNode: Record<string, unknown> = {
    '@id': collectionId,
    '@type': 'Collection',
    name: profile.siteTitle,
    'dcterms:title': profile.siteTitle,
    alternateName: [profile.subtitleEn, profile.subtitleId].filter(Boolean),
    description: profile.aboutLeadEn,
    'dcterms:description': profile.aboutLeadEn,
    curator: {
      '@type': 'Person',
      name: profile.curatorName,
    },
    'dcterms:creator': profile.curatorName,
    temporalCoverage: `${profile.spanStart}/${profile.spanEnd}`,
    'dcterms:temporal': `${profile.spanStart}/${profile.spanEnd}`,
    collectionSize: plates.length,
    hasPart: clusters.map((c) => ({
      '@type': 'Collection',
      identifier: c.id,
      name: c.archiveTitle,
      alternateName: c.archiveLabel,
      description: c.summary,
      spatialCoverage: c.originCity,
    })),
  };

  const plateNodes = plates.map((plate) =>
    buildPlateJsonLdNode(plate, clusterById.get(plate.clusterId), originBaseUrl)
  );

  return {
    '@context': JSONLD_CONTEXT,
    '@graph': [collectionNode, ...plateNodes],
  };
}

export function buildArchiveDublinCoreXml(
  profile: ArchiveProfile,
  clusters: StrainCluster[],
  plates: ArchivePlate[]
): string {
  const clusterById = new Map(clusters.map((c) => [c.id, c]));
  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"',
    '         xmlns:dcterms="http://purl.org/dc/terms/"',
    '         xmlns:dc="http://purl.org/dc/elements/1.1/">',
    `  <rdf:Description rdf:about="urn:spora:collection:${escapeXml(profile.siteTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}">`,
    `    <dcterms:title>${escapeXml(profile.siteTitle)}</dcterms:title>`,
    `    <dcterms:description>${escapeXml(profile.aboutLeadEn)}</dcterms:description>`,
    `    <dcterms:creator>${escapeXml(profile.curatorName)}</dcterms:creator>`,
    `    <dcterms:temporal>${escapeXml(`${profile.spanStart}/${profile.spanEnd}`)}</dcterms:temporal>`,
    '  </rdf:Description>',
  ];

  for (const plate of plates) {
    const cluster = clusterById.get(plate.clusterId);
    const edtfDate = formatPlateEdtfDate(plate);
    const rightsInfo = getRightsPresetInfo(plate.rightsUri, plate.repository);
    const safeOriginUrl = getSafeExternalUrl(plate.sourceUrl);

    lines.push(`  <rdf:Description rdf:about="urn:spora:plate:${escapeXml(plate.id)}">`);
    lines.push(`    <dcterms:identifier>${escapeXml(plate.catalogCode)}</dcterms:identifier>`);
    lines.push(`    <dcterms:title>${escapeXml(plate.title)}</dcterms:title>`);
    if (plate.sloganId && plate.sloganId !== plate.title) {
      lines.push(`    <dcterms:alternative>${escapeXml(plate.sloganId)}</dcterms:alternative>`);
    }
    if (plate.sloganEn && plate.sloganEn !== plate.sloganId && plate.sloganEn !== plate.title) {
      lines.push(`    <dcterms:alternative>${escapeXml(plate.sloganEn)}</dcterms:alternative>`);
    }
    lines.push(`    <dcterms:creator>${escapeXml(plate.collective)}</dcterms:creator>`);
    lines.push(
      `    <dcterms:created rdf:datatype="http://id.loc.gov/datatypes/edtf/">${escapeXml(edtfDate)}</dcterms:created>`
    );
    lines.push(`    <dcterms:spatial>${escapeXml(plate.city)}</dcterms:spatial>`);
    lines.push(`    <dcterms:medium>${escapeXml(plate.medium)}</dcterms:medium>`);
    lines.push(`    <dcterms:extent>${escapeXml(plate.dimensions)}</dcterms:extent>`);
    lines.push(`    <dcterms:publisher>${escapeXml(plate.repository)}</dcterms:publisher>`);
    lines.push(`    <dcterms:rights rdf:resource="${escapeXml(rightsInfo.uri)}" />`);
    if (safeOriginUrl) {
      lines.push(`    <dcterms:source rdf:resource="${escapeXml(safeOriginUrl)}" />`);
    }
    lines.push(
      `    <dcterms:isPartOf>${escapeXml(cluster?.archiveTitle ?? plate.clusterId)}</dcterms:isPartOf>`
    );
    lines.push(`    <dcterms:description>${escapeXml(plate.description)}</dcterms:description>`);
    lines.push('  </rdf:Description>');
  }

  lines.push('</rdf:RDF>');
  return lines.join('\n');
}
