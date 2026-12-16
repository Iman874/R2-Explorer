// Pemetaan ekstensi file ke ikon dan warna mengikuti konvensi Google Drive:
// dokumen biru, spreadsheet hijau, presentasi kuning, PDF merah, media ungu/oranye,
// dan berkas umum abu-abu. Folder selalu abu-abu.

const EXTENSION_GROUPS = [
	{
		icon: "image",
		color: "#1e8e3e",
		extensions: [
			"jpg",
			"jpeg",
			"png",
			"gif",
			"webp",
			"svg",
			"bmp",
			"heic",
			"avif",
			"tiff",
		],
	},
	{
		icon: "picture_as_pdf",
		color: "#ea4335",
		extensions: ["pdf"],
	},
	{
		icon: "movie",
		color: "#9334e6",
		extensions: ["mp4", "mov", "avi", "mkv", "webm", "m4v", "wmv"],
	},
	{
		icon: "audiotrack",
		color: "#f29900",
		extensions: ["mp3", "wav", "ogg", "flac", "m4a", "aac"],
	},
	{
		icon: "folder_zip",
		color: "#5f6368",
		extensions: ["zip", "rar", "7z", "tar", "gz", "bz2", "xz"],
	},
	{
		icon: "table_chart",
		color: "#0f9d58",
		extensions: ["csv", "xls", "xlsx", "tsv"],
	},
	{
		icon: "slideshow",
		color: "#f4b400",
		extensions: ["ppt", "pptx", "odp"],
	},
	{
		icon: "description",
		color: "#4285f4",
		extensions: ["doc", "docx", "txt", "rtf", "md", "odt", "log"],
	},
	{
		icon: "code",
		color: "#00838f",
		extensions: [
			"js",
			"ts",
			"jsx",
			"tsx",
			"json",
			"html",
			"css",
			"scss",
			"php",
			"py",
			"go",
			"java",
			"dart",
			"sql",
			"sh",
			"xml",
			"yml",
			"yaml",
			"toml",
			"ini",
		],
	},
];

const DEFAULT_TYPE = { icon: "insert_drive_file", color: "#5f6368" };
const FOLDER_TYPE = { icon: "folder", color: "#5f6368" };

/**
 * Mengembalikan ikon Material dan warna untuk satu baris file/folder.
 * Ekstensi tidak dikenal memakai ikon file generik berwarna abu-abu.
 *
 * @param {{ name: string, type?: string }} row baris file hasil listing bucket
 * @returns {{ icon: string, color: string }}
 */
export function getFileType(row) {
	if (row.type === "folder") {
		return FOLDER_TYPE;
	}

	const name = row.name || "";
	const ext = name.includes(".") ? name.split(".").pop().toLowerCase() : "";

	for (const group of EXTENSION_GROUPS) {
		if (group.extensions.includes(ext)) {
			return { icon: group.icon, color: group.color };
		}
	}
	return DEFAULT_TYPE;
}
