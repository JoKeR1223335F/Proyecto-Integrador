import com.google.common.collect.ImmutableList;
import org.apache.commons.io.FileUtils;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import java.nio.file.Files;
import java.nio.file.Path;

public class DemoInformes {
  record Fila(String concepto, int total) {}

  public static void main(String[] args) throws Exception {
    var filas = ImmutableList.of(new Fila("Destinos", 1),
        new Fila("Publicaciones", 1), new Fila("Comentarios", 2));
    Path salida = Path.of("reportes-demo");
    FileUtils.forceMkdir(salida.toFile());

    try (var excel = new XSSFWorkbook();
         var archivo = Files.newOutputStream(salida.resolve("panel.xlsx"))) {
      var hoja = excel.createSheet("Indicadores VIAJO");
      var cabecera = hoja.createRow(0);
      cabecera.createCell(0).setCellValue("Concepto");
      cabecera.createCell(1).setCellValue("Total");
      int i = 1;
      for (var fila : filas) {
        var celdas = hoja.createRow(i++);
        celdas.createCell(0).setCellValue(fila.concepto());
        celdas.createCell(1).setCellValue(fila.total());
      }
      excel.write(archivo);
    }

    try (var word = new XWPFDocument();
         var archivo = Files.newOutputStream(salida.resolve("resumen.docx"))) {
      word.createParagraph().createRun().setText("VIAJO · Resumen de demostración");
      for (var fila : filas) {
        word.createParagraph().createRun().setText(fila.concepto() + ": " + fila.total());
      }
      word.write(archivo);
    }
  }
}
